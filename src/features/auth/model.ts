/** Restrict post-login navigation to customer destinations, never arbitrary URLs. */
export function safeReturnTo(value: unknown): string {
  return typeof value === 'string' && ['/account', '/cart', '/checkout'].includes(value)
    ? value : '/account'
}

export function loginErrorMessage(error: unknown): string | undefined {
  if (!error) return undefined
  return 'Google sign-in was not completed. Please try again.'
}
