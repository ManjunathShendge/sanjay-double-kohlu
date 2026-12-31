import * as Sentry from '@sentry/nextjs'

// One place to report failures that must reach the team (payments, checkout, email).
// Sent to Sentry when it is configured; always logged as well.

type Context = Record<string, string | number | boolean | null | undefined> & { area: 'payments' | 'checkout' | 'email' | 'admin' | 'security' }

export function reportError(error: unknown, context: Context) {
  console.error('[store error]', context, error)
  Sentry.withScope((scope) => {
    scope.setTag('area', context.area)
    scope.setContext('store', context)
    Sentry.captureException(error)
  })
}
