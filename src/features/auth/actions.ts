'use server'

import { headers } from 'next/headers'

import { getServerAuth, isCustomerAuthConfigured } from '@/lib/auth/server'

import {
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

/** Server actions only run for same-origin requests, so the Origin header is the site's own address. */
async function siteOrigin() {
  const origin = (await headers()).get('origin')
  return origin ?? process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'
}

async function callbackUrl(flow: 'signup' | 'recovery', returnTo?: string) {
  const url = new URL('/auth/callback', await siteOrigin())
  url.searchParams.set('flow', flow)
  if (returnTo) url.searchParams.set('returnTo', safeReturnTo(returnTo))
  return url.toString()
}

export async function signInWithPasswordAction(input: { email: unknown; password: unknown; returnTo: unknown }): Promise<AuthResult> {
  if (!isCustomerAuthConfigured()) return UNAVAILABLE
  const { values, errors } = validateSignIn(input)
  if (Object.keys(errors).length) return { ok: false, message: 'Please check the highlighted fields.', errors }
  const { error } = await (await getServerAuth()).auth.signInWithPassword(values)
  if (error) return { ok: false, message: friendly(error), unconfirmed: error.code === 'email_not_confirmed' }
  return { ok: true, redirectTo: safeReturnTo(input.returnTo) }
}

export async function signUpAction(input: { fullName: unknown; email: unknown; password: unknown; returnTo: unknown }): Promise<AuthResult> {
  if (!isCustomerAuthConfigured()) return UNAVAILABLE
  const { values, errors } = validateSignUp(input)
  if (Object.keys(errors).length) return { ok: false, message: 'Please check the highlighted fields.', errors }
  const { data, error } = await (await getServerAuth()).auth.signUp({
    email: values.email,
    password: values.password,
    options: {
      data: { full_name: values.fullName },
      emailRedirectTo: await callbackUrl('signup', safeReturnTo(input.returnTo)),
    },
  })
  if (error) return { ok: false, message: friendly(error) }
  // With email confirmation switched off, Supabase signs the customer in straight away.
  if (data.session) return { ok: true, redirectTo: safeReturnTo(input.returnTo) }
  return { ok: true }
}

export async function resendConfirmationAction(input: { email: unknown; returnTo: unknown }): Promise<AuthResult> {
  if (!isCustomerAuthConfigured()) return UNAVAILABLE
  const { email, error: emailError } = validateEmailOnly(input.email)
  if (emailError) return { ok: false, message: emailError, errors: { email: emailError } }
  const { error } = await (await getServerAuth()).auth.resend({
    type: 'signup',
    email,
    options: { emailRedirectTo: await callbackUrl('signup', safeReturnTo(input.returnTo)) },
  })
  if (error) return { ok: false, message: friendly(error) }
  return { ok: true }
}

export async function requestPasswordResetAction(input: { email: unknown }): Promise<AuthResult> {
  if (!isCustomerAuthConfigured()) return UNAVAILABLE
  const { email, error: emailError } = validateEmailOnly(input.email)
  if (emailError) return { ok: false, message: emailError, errors: { email: emailError } }
  const { error } = await (await getServerAuth()).auth.resetPasswordForEmail(email, { redirectTo: await callbackUrl('recovery') })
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
export async function signInWithGoogleTokenAction(input: { idToken: unknown; accessToken: unknown; returnTo: unknown }): Promise<AuthResult> {
  if (!isCustomerAuthConfigured()) return UNAVAILABLE
  if (typeof input.idToken !== 'string' || !input.idToken || input.idToken.length > 8192) {
    return { ok: false, message: 'Google sign-in was not completed. Please try again.' }
  }
  const accessToken = typeof input.accessToken === 'string' && input.accessToken.length <= 8192 ? input.accessToken : undefined
  const { error } = await (await getServerAuth()).auth.signInWithIdToken({ provider: 'google', token: input.idToken, access_token: accessToken })
  if (error) return { ok: false, message: error.status === 429 ? friendly(error) : 'Google sign-in could not be completed. Please try again or use email.' }
  return { ok: true, redirectTo: safeReturnTo(input.returnTo) }
}
