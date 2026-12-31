import { CONSENT_REQUIRED, hasConsent } from '@/lib/consent'

/**
 * Per hour. A visitor is one IP address (or IPv6 block), which a household or a mobile
 * network can share, so those limits are higher than the per-account ones.
 */
export const AUTH_LIMITS = {
  signInFailuresPerVisitor: 20,
  signInFailuresPerAccount: 10,
  signUpsPerVisitor: 10,
  /** Confirmation and password reset emails. */
  emailsPerVisitor: 10,
  emailsPerAccount: 3,
} as const

/** Restrict post-login navigation to customer destinations, never arbitrary URLs. */
export function safeReturnTo(value: unknown): string {
  return typeof value === 'string' && ['/account', '/cart', '/checkout', '/admin', '/studio'].includes(value)
    ? value : '/account'
}

export function loginErrorMessage(error: unknown): string | undefined {
  if (!error) return undefined
  if (error === 'link') return 'That link has expired or was already used. Sign in, or request a new link below.'
  return 'Google sign-in was not completed. Please try again.'
}

export type AuthMode = 'signin' | 'signup'

export function authMode(value: unknown): AuthMode {
  return value === 'signup' ? 'signup' : 'signin'
}

export const MIN_PASSWORD_LENGTH = 8
const MAX_PASSWORD_LENGTH = 72 // Supabase (bcrypt) ignores anything longer.

export interface PasswordStrength {
  /** 0 (empty) to 4 (strong). */
  score: 0 | 1 | 2 | 3 | 4
  label: string
  checks: { length: boolean; mixedCase: boolean; number: boolean; symbol: boolean }
}

export function passwordStrength(password: string): PasswordStrength {
  const checks = {
    length: password.length >= MIN_PASSWORD_LENGTH,
    mixedCase: /[a-z]/.test(password) && /[A-Z]/.test(password),
    number: /\d/.test(password),
    symbol: /[^A-Za-z0-9]/.test(password),
  }
  if (!password) return { score: 0, label: '', checks }
  const extras = [checks.mixedCase, checks.number, checks.symbol].filter(Boolean).length
  const score = (!checks.length ? 1 : extras <= 1 ? 2 : extras === 2 ? 3 : 4) as PasswordStrength['score']
  return { score, label: ['', 'Too short', 'Fair', 'Good', 'Strong'][score], checks }
}

export type AuthFieldErrors = Partial<Record<'fullName' | 'email' | 'password' | 'confirmPassword' | 'consent', string>>

const text = (value: unknown) => (typeof value === 'string' ? value : '')

export function normalizeEmail(value: unknown) {
  return text(value).trim().toLowerCase()
}

function emailError(email: string) {
  if (!email) return 'Enter your email address.'
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return 'Enter a valid email address.'
  return undefined
}

function newPasswordError(password: string) {
  if (!password) return 'Create a password.'
  if (password.length < MIN_PASSWORD_LENGTH) return `Use at least ${MIN_PASSWORD_LENGTH} characters.`
  if (password.length > MAX_PASSWORD_LENGTH) return `Keep it under ${MAX_PASSWORD_LENGTH} characters.`
  if (passwordStrength(password).score < 3) return 'Mix in capitals, numbers or symbols to make it stronger.'
  return undefined
}

const compact = (errors: AuthFieldErrors) =>
  Object.fromEntries(Object.entries(errors).filter(([, message]) => message)) as AuthFieldErrors

/** Shared by the forms and the server actions; the server result is authoritative. */
export function validateSignIn(input: { email: unknown; password: unknown; consent?: unknown }) {
  const values = { email: normalizeEmail(input.email), password: text(input.password) }
  return {
    values,
    errors: compact({
      email: emailError(values.email),
      password: values.password ? undefined : 'Enter your password.',
      consent: hasConsent(input.consent) ? undefined : CONSENT_REQUIRED,
    }),
  }
}

export function validateSignUp(input: { fullName: unknown; email: unknown; password: unknown; consent?: unknown }) {
  const values = { fullName: text(input.fullName).trim().replace(/\s+/g, ' '), email: normalizeEmail(input.email), password: text(input.password) }
  return {
    values,
    errors: compact({
      fullName: !values.fullName ? 'Enter your name.' : values.fullName.length > 120 ? 'Keep your name under 120 characters.' : undefined,
      email: emailError(values.email),
      password: newPasswordError(values.password),
      consent: hasConsent(input.consent) ? undefined : CONSENT_REQUIRED,
    }),
  }
}

export function validateEmailOnly(input: unknown) {
  const email = normalizeEmail(input)
  return { email, error: emailError(email) }
}

export function validateNewPassword(input: { password: unknown; confirmPassword: unknown }) {
  const password = text(input.password)
  return {
    password,
    errors: compact({
      password: newPasswordError(password),
      confirmPassword: password && text(input.confirmPassword) !== password ? 'The passwords do not match.' : undefined,
    }),
  }
}
