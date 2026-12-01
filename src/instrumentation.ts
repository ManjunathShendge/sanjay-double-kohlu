import type { Instrumentation } from 'next'

// Runs once when a server instance starts. Initialise telemetry and
// error-reporting SDKs here.
export async function register() {}

// Called for every server-side error Next.js captures. Forward these to the
// error-reporting service once one is chosen.
export const onRequestError: Instrumentation.onRequestError = async (
  err,
  request,
  context,
) => {
  const message = err instanceof Error ? err.message : String(err)
  const digest =
    typeof err === 'object' && err !== null && 'digest' in err
      ? String(err.digest)
      : undefined

  console.error(
    JSON.stringify({
      level: 'error',
      message,
      digest,
      path: request.path,
      method: request.method,
      routePath: context.routePath,
      routeType: context.routeType,
    }),
  )
}
