import * as Sentry from '@sentry/nextjs'
import type { Instrumentation } from 'next'

// Runs once when a server instance starts. Error alerts go to Sentry when
// SENTRY_DSN is set; without it nothing is sent and errors are only logged.
export async function register() {
  const dsn = process.env.SENTRY_DSN || process.env.NEXT_PUBLIC_SENTRY_DSN
  if (!dsn) return
  Sentry.init({
    dsn,
    environment: process.env.SENTRY_ENVIRONMENT ?? process.env.NODE_ENV,
    // Every request is traced locally; 10% in production keeps costs low.
    tracesSampleRate: process.env.NODE_ENV === 'development' ? 1 : 0.1,
    // Keep customer data out of reports: no user info, cookies (session tokens), request
    // bodies (checkout forms), query strings or referring page (it can hold an order's key).
    // Only the browser is kept.
    dataCollection: {
      userInfo: false,
      cookies: false,
      httpHeaders: { request: { allow: ['user-agent'] }, response: false },
      httpBodies: [],
      urlQueryParams: false,
    },
  })
}

// Called for every server-side error Next.js captures: logged, then sent to Sentry.
export const onRequestError: Instrumentation.onRequestError = async (err, request, context) => {
  const message = err instanceof Error ? err.message : String(err)
  const digest = typeof err === 'object' && err !== null && 'digest' in err ? String(err.digest) : undefined
  console.error(JSON.stringify({
    level: 'error',
    message,
    digest,
    path: request.path,
    method: request.method,
    routePath: context.routePath,
    routeType: context.routeType,
  }))
  Sentry.captureRequestError(err, request, context)
}
