'use client' // Error boundaries must be Client Components

import * as Sentry from '@sentry/nextjs'
import { useEffect } from 'react'

export default function Error({
  error,
  retry,
}: {
  error: unknown
  retry: () => void
}) {
  useEffect(() => {
    // Browser render errors go to Sentry here; server errors through onRequestError in src/instrumentation.ts.
    console.error(error)
    Sentry.captureException(error)
  }, [error])

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
      <h1 className="text-2xl font-semibold">Something went wrong</h1>
      <p className="text-zinc-600 dark:text-zinc-400">
        Please try again. If the problem continues, contact support.
      </p>
      <button
        type="button"
        onClick={() => retry()}
        className="rounded-full bg-foreground px-5 py-2 text-background"
      >
        Try again
      </button>
    </main>
  )
}
