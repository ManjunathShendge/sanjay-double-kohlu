// One place to report failures that must reach the team (payments, checkout, email).

export function reportError(error: unknown, context: Record<string, string | number | boolean | null | undefined>) {
  console.error('[store error]', context, error)
}
