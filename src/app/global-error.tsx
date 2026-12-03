'use client' // Error boundaries must be Client Components

import * as Sentry from '@sentry/nextjs'
import { useEffect } from 'react'

// Replaces the root layout when it fails, so it renders its own <html> and <body>
// and does not receive global styles.
export default function GlobalError({
  error,
  retry,
}: {
  error: unknown
  retry: () => void
}) {
  useEffect(() => {
    console.error(error)
    Sentry.captureException(error)
  }, [error])

  return (
    <html lang="en">
      <body style={{ fontFamily: 'system-ui, sans-serif', padding: '2rem', textAlign: 'center' }}>
        <title>Something went wrong</title>
        <h1>Something went wrong</h1>
        <p>Please try again. If the problem continues, contact support.</p>
        <button type="button" onClick={() => retry()}>
          Try again
        </button>
      </body>
    </html>
  )
}
