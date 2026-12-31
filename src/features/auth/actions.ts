'use server'

import { recordActivity } from '@/features/activity/server/record'
import { getServerAuth, isCustomerAuthConfigured } from '@/lib/auth/server'
import { CONSENT_REQUIRED, CONSENT_VERSION, hasConsent } from '@/lib/consent'
import { clientHash } from '@/lib/security/client-hash'
import { isRateLimited, recordRateHit } from '@/lib/security/rate-limit'

import {
  AUTH_LIMITS,
  safeReturnTo,
  validateEmailOnly,
  validateNewPassword,
  validateSignIn,
  validateSignUp,
  type AuthFieldErrors,
} from './model'

export type AuthResult =
  | { ok: true; redirectTo?: string }
  | { ok: false; message: string; errors?: AuthFieldErrors; unconfirmed?: boolean }

/** Failed attempts go to the activity log (successful sign-ins are logged by the database). */
function logAuthFailure(action: string, summary: string, email: string | null, error: { code?: string; status?: number }) {
  return recordActivity({
    category: 'security', action, actorType: 'guest', actorEmail: email,
    targetType: 'user', targetId: email, summary, detail: { code: error.code ?? null, status: error.status ?? null },
  })
}

type ServerAuth = Awaited<ReturnType<typeof getServerAuth>>

/**
 * Keeps the policy version a customer agreed to, and when, on their account. Only
 * written when it changes, so a normal sign-in costs nothing extra.
 */
async function rememberConsent(auth: ServerAuth, user: { user_metadata?: Record<string, unknown> } | null) {
  if (!user || user.user_metadata?.consent_version === CONSENT_VERSION) return
  await auth.auth.updateUser({ data: { consent_version: CONSENT_VERSION, consent_at: new Date().toISOString() } })
}

const UNAVAILABLE = { ok: false, message: 'Account sign-in is temporarily unavailable. You can still shop and check out.' } as const

/** Maps Supabase errors to plain messages without revealing whether an account exists. */
function friendly(error: { code?: string; status?: number; message: string }): string {
  switch (error.code) {
    case 'invalid_credentials': return 'That email and password do not match. Try again or reset your password.'
    case 'email_not_confirmed': return 'Please confirm your email first. We can send the link again.'
    case 'over_email_send_rate_limit': return 'We have sent several emails already. Please wait a few minutes and try again.'
    case 'over_request_rate_limit': return 'Too many attempts. Please wait a minute and try again.'
    case 'weak_password': return 'Choose a stronger password.'
    case 'same_password': return 'Your new password must be different from the old one.'
    case 'signup_disabled': return 'New accounts are paused right now. Please try again later.'
    default: return error.status === 429 ? 'Too many attempts. Please wait a minute and try again.' : 'Something went wrong. Please try again.'
  }
}

const TOO_MANY_EMAILS = 'We have sent several emails already. Please wait an hour and try again.'

/** Rate limit subjects: this visitor, and the account being signed in to or emailed. */
async function limitSubjects(email: string) {
  return { visitor: `visitor:${await clientHash()}`, account: `email:${email.toLowerCase()}` }
}

/**
 * Links in sign-up and reset emails always point at the site's configured address, never
 * at a request header, so a forged request cannot send a customer's link elsewhere.
 */
function callbackUrl(flow: 'signup' | 'recovery', returnTo?: string) {
  const url = new URL('/auth/callback', process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000')
  url.searchParams.set('flow', flow)
  if (returnTo) url.searchParams.set('returnTo', safeReturnTo(returnTo))
  return url.toString()
}

/** Counts a confirmation or reset email, unless this visitor or address has had enough this hour. */
async function allowAuthEmail(email: string) {
  const { visitor, account } = await limitSubjects(email)
  if (await isRateLimited('auth_email', [{ subject: visitor, max: AUTH_LIMITS.emailsPerVisitor }, { subject: account, max: AUTH_LIMITS.emailsPerAccount }])) return false
  await recordRateHit('auth_email', [visitor, account])
  return true
}

export async function signInWithPasswordAction(input: { email: unknown; password: unknown; consent: unknown; returnTo: unknown }): Promise<AuthResult> {
  if (!isCustomerAuthConfigured()) return UNAVAILABLE
  const { values, errors } = validateSignIn(input)
  if (Object.keys(errors).length) return { ok: false, message: 'Please check the highlighted fields.', errors }
  const { visitor, account } = await limitSubjects(values.email)
  if (await isRateLimited('sign_in', [{ subject: visitor, max: AUTH_LIMITS.signInFailuresPerVisitor }, { subject: account, max: AUTH_LIMITS.signInFailuresPerAccount }])) {
    return { ok: false, message: 'Too many failed sign-ins. Please wait an hour and try again, or reset your password.' }
  }
  const auth = await getServerAuth()
  const { data, error } = await auth.auth.signInWithPassword(values)
  // Only wrong passwords count: an unconfirmed email means the password was right.
  if (error?.code === 'invalid_credentials') await recordRateHit('sign_in', [visitor, account])
  if (error) await logAuthFailure('auth.sign_in_failed', `Failed sign-in for ${values.email} (${error.code ?? 'error'})`, values.email, error)
  if (error) return { ok: false, message: friendly(error), unconfirmed: error.code === 'email_not_confirmed' }
  await rememberConsent(auth, data.user)
  return { ok: true, redirectTo: safeReturnTo(input.returnTo) }
}

export async function signUpAction(input: { fullName: unknown; email: unknown; password: unknown; consent: unknown; returnTo: unknown }): Promise<AuthResult> {
  if (!isCustomerAuthConfigured()) return UNAVAILABLE
  const { values, errors } = validateSignUp(input)
  if (Object.keys(errors).length) return { ok: false, message: 'Please check the highlighted fields.', errors }
  const { visitor, account } = await limitSubjects(values.email)
  if (await isRateLimited('sign_up', [{ subject: visitor, max: AUTH_LIMITS.signUpsPerVisitor }])
    || await isRateLimited('auth_email', [{ subject: account, max: AUTH_LIMITS.emailsPerAccount }])) {
    return { ok: false, message: TOO_MANY_EMAILS }
  }
  // Each sign-up sends a confirmation email.
  await Promise.all([recordRateHit('sign_up', [visitor]), recordRateHit('auth_email', [account])])
  const { data, error } = await (await getServerAuth()).auth.signUp({
    email: values.email,
    password: values.password,
    options: {
      data: { full_name: values.fullName, consent_version: CONSENT_VERSION, consent_at: new Date().toISOString() },
      emailRedirectTo: callbackUrl('signup', safeReturnTo(input.returnTo)),
    },
  })
  if (error) {
    await logAuthFailure('auth.sign_up_failed', `Failed sign-up for ${values.email} (${error.code ?? 'error'})`, values.email, error)
    return { ok: false, message: friendly(error) }
  }
  // With email confirmation switched off, Supabase signs the customer in straight away.
  if (data.session) return { ok: true, redirectTo: safeReturnTo(input.returnTo) }
  return { ok: true }
}

export async function resendConfirmationAction(input: { email: unknown; returnTo: unknown }): Promise<AuthResult> {
  if (!isCustomerAuthConfigured()) return UNAVAILABLE
  const { email, error: emailError } = validateEmailOnly(input.email)
  if (emailError) return { ok: false, message: emailError, errors: { email: emailError } }
  if (!(await allowAuthEmail(email))) return { ok: false, message: TOO_MANY_EMAILS }
  const { error } = await (await getServerAuth()).auth.resend({
    type: 'signup',
    email,
    options: { emailRedirectTo: callbackUrl('signup', safeReturnTo(input.returnTo)) },
  })
  if (error) return { ok: false, message: friendly(error) }
  return { ok: true }
}

export async function requestPasswordResetAction(input: { email: unknown }): Promise<AuthResult> {
  if (!isCustomerAuthConfigured()) return UNAVAILABLE
  const { email, error: emailError } = validateEmailOnly(input.email)
  if (emailError) return { ok: false, message: emailError, errors: { email: emailError } }
  // Limited per request, not per account, so the answer still says nothing about whether one exists.
  if (!(await allowAuthEmail(email))) return { ok: false, message: TOO_MANY_EMAILS }
  const { error } = await (await getServerAuth()).auth.resetPasswordForEmail(email, { redirectTo: callbackUrl('recovery') })
  await recordActivity({ category: 'security', action: 'auth.password_reset_requested', actorType: 'guest', actorEmail: email, targetType: 'user', targetId: email, summary: `Password reset requested for ${email}` })
  // Unknown emails get the same answer, so the form cannot be used to find accounts.
  if (error && (error.status === 429 || error.code?.startsWith('over_'))) return { ok: false, message: friendly(error) }
  return { ok: true }
}

export async function updatePasswordAction(input: { password: unknown; confirmPassword: unknown }): Promise<AuthResult> {
  if (!isCustomerAuthConfigured()) return UNAVAILABLE
  const { password, errors } = validateNewPassword(input)
  if (Object.keys(errors).length) return { ok: false, message: 'Please check the highlighted fields.', errors }
  const auth = await getServerAuth()
  const { data: { user } } = await auth.auth.getUser()
  if (!user) return { ok: false, message: 'Your reset link has expired. Request a new one from the sign-in page.' }
  const { error } = await auth.auth.updateUser({ password })
  if (error) return { ok: false, message: friendly(error) }
  return { ok: true, redirectTo: '/account' }
}

/**
 * Finishes Google sign-in from the Firebase popup: Supabase checks the Google ID token
 * (signature, audience, expiry) and signs the customer in, creating the account the
 * first time. Google must be switched on in Supabase with the Firebase web client ID.
 */
export async function signInWithGoogleTokenAction(input: { idToken: unknown; accessToken: unknown; consent: unknown; returnTo: unknown }): Promise<AuthResult> {
  if (!isCustomerAuthConfigured()) return UNAVAILABLE
  if (!hasConsent(input.consent)) return { ok: false, message: CONSENT_REQUIRED, errors: { consent: CONSENT_REQUIRED } }
  if (typeof input.idToken !== 'string' || !input.idToken || input.idToken.length > 8192) {
    return { ok: false, message: 'Google sign-in was not completed. Please try again.' }
  }
  const accessToken = typeof input.accessToken === 'string' && input.accessToken.length <= 8192 ? input.accessToken : undefined
  const auth = await getServerAuth()
  const { data, error } = await auth.auth.signInWithIdToken({ provider: 'google', token: input.idToken, access_token: accessToken })
  if (error) {
    await logAuthFailure('auth.google_sign_in_failed', `Failed Google sign-in (${error.code ?? 'error'})`, null, error)
    return { ok: false, message: error.status === 429 ? friendly(error) : 'Google sign-in could not be completed. Please try again or use email.' }
  }
  await rememberConsent(auth, data.user)
  return { ok: true, redirectTo: safeReturnTo(input.returnTo) }
}
