import { connection } from 'next/server'

// Liveness check for load balancers and uptime monitors.
// connection() makes this run per request instead of being prerendered at build time.
export async function GET() {
  await connection()
  return Response.json({ status: 'ok', time: new Date().toISOString() })
}
