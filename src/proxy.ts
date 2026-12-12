import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { getAuthConfig } from '@/lib/auth/config'
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request })
  response.headers.set('Cache-Control', 'private, no-store')
  const config = getAuthConfig()
  if (!config.ready) return response
  const supabase = createServerClient(config.url, config.key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(values) {
        values.forEach(({ name, value }) => request.cookies.set(name, value))
        response = NextResponse.next({ request })
        values.forEach(({ name, value, options }) => response.cookies.set(name, value, options))
        response.headers.set('Cache-Control', 'private, no-store')
        response.headers.set('Pragma', 'no-cache')
        response.headers.set('Expires', '0')
      },
    },
  })
  // Refresh here; protected data still requires a verified user on the server.
  await supabase.auth.getClaims()
  return response
}
// Admin and Studio are included so a staff session stays fresh while they work.
export const config = { matcher: ['/login', '/reset-password', '/account/:path*', '/auth/:path*', '/admin/:path*', '/studio/:path*'] }
