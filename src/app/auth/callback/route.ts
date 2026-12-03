import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { getAuthConfig } from '@/lib/auth/config'
import { safeReturnTo } from '@/features/auth/model'
export async function GET(request: NextRequest) {
  const config = getAuthConfig()
  const code = request.nextUrl.searchParams.get('code')
  const destination = safeReturnTo(request.nextUrl.searchParams.get('returnTo'))
  const response = NextResponse.redirect(new URL(destination, request.url))
  response.headers.set('Cache-Control', 'private, no-store')
  if (config.ready && code && !request.nextUrl.searchParams.has('error')) {
    const supabase = createServerClient(config.url, config.key, {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(values) { values.forEach(({ name, value, options }) => response.cookies.set(name, value, options)) },
      },
    })
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error) return response
  }
  // Preserve cleared PKCE cookies, but never echo provider errors or codes.
  response.headers.set('Location', new URL('/login?error=oauth', request.url).toString())
  return response
}
