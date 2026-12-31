import * as Sentry from '@sentry/nextjs'

// Browser error alerts (checkout and payment screens included). Off unless
// NEXT_PUBLIC_SENTRY_DSN is set.
const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN

if (dsn) {
  Sentry.init({
    dsn,
    environment: process.env.NEXT_PUBLIC_SENTRY_ENVIRONMENT ?? process.env.NODE_ENV,
    // Every page load is traced locally; 10% in production keeps costs low.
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
    // Noise from browser extensions and flaky networks, not store bugs.
    ignoreErrors: ['ResizeObserver loop limit exceeded', 'ResizeObserver loop completed with undelivered notifications', /^Failed to fetch$/, /^Load failed$/],
    // Scripts that extensions and automation tools inject into the page, never served by us:
    // our code always loads from this site's own /_next/ address.
    denyUrls: [/^app:\/\//, /^(chrome|moz|safari-web)-extension:\/\//],
  })
}

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart
