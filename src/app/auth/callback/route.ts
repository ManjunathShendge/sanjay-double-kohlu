import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { getAuthConfig } from '@/lib/auth/config'
import { safeReturnTo } from '@/features/auth/model'
import { CONSENT_VERSION, hasConsent } from '@/lib/consent'

// Finishes Google sign-in, email confirmation (flow=signup) and password reset (flow=recovery).
export async function GET(request: NextRequest) {
  const config = getAuthConfig()
  const params = request.nextUrl.searchParams
  const code = params.get('code')
  const flow = params.get('flow')
  const destination = flow === 'recovery' ? '/reset-password' : safeReturnTo(params.get('returnTo'))
  const response = NextResponse.redirect(new URL(destination, request.url))
  response.headers.set('Cache-Control', 'private, no-store')
  if (config.ready && code && !params.has('error')) {
    const supabase = createServerClient(config.url, config.key, {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(values) { values.forEach(({ name, value, options }) => response.cookies.set(name, value, options)) },
      },
    })
    const { data, error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error) {
      // Google's redirect sign-in carries the consent ticked before it started.
      if (hasConsent(params.get('consent')) && data.user?.user_metadata?.consent_version !== CONSENT_VERSION) {
        await supabase.auth.updateUser({ data: { consent_version: CONSENT_VERSION, consent_at: new Date().toISOString() } })
      }
      return response
    }
  }
  // Preserve cleared PKCE cookies, but never echo provider errors or codes.
  // An email link opened in another browser still confirms the address; the customer just signs in.
  const reason = flow === 'signup' || flow === 'recovery' ? 'link' : 'oauth'
  response.headers.set('Location', new URL(`/login?error=${reason}`, request.url).toString())
  return response
}
