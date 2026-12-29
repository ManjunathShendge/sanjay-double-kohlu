import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { getAuthConfig } from '@/lib/auth/config'
import { apiVersion, dataset, isSanityConfigured, projectId } from '@/sanity/env'

// Product and collection pages stream, so a notFound() inside them cannot set a 404 status.
// Unknown slugs are answered here instead, before rendering starts, so old or mistyped links
// (including Shopify-era ones Google still knows) get a real 404 rather than an error.
const SLUGS_QUERY = `{"products": *[_type == "product" && defined(slug.current)].slug.current, "collections": *[_type == "collection" && defined(slug.current)].slug.current}`
let slugCache: { at: number; products: Set<string>; collections: Set<string> } | null = null

async function catalogSlugs() {
  if (slugCache && Date.now() - slugCache.at < 60_000) return slugCache
  const url = `https://${projectId}.apicdn.sanity.io/v${apiVersion}/data/query/${dataset}?query=${encodeURIComponent(SLUGS_QUERY)}`
  const response = await fetch(url, { signal: AbortSignal.timeout(3000) })
  if (!response.ok) throw new Error(`Sanity slug lookup failed: ${response.status}`)
  const { result } = (await response.json()) as { result: { products: string[]; collections: string[] } }
  const trimmed = (slugs: string[]) => new Set(slugs.map((slug) => slug.trim()))
  slugCache = { at: Date.now(), products: trimmed(result.products), collections: trimmed([...result.collections, 'all']) }
  return slugCache
}

/** The slug without stray spaces, or null when the path cannot be decoded. */
function cleanSlug(pathname: string) {
  try {
    return decodeURIComponent(pathname.split('/')[2] ?? '').trim()
  } catch {
    return null
  }
}

async function catalogPageExists(pathname: string, slug: string | null) {
  const section = pathname.split('/')[1]
  if (slug === null) return false
  // If Sanity cannot be reached, let the page render rather than hide real products.
  if (!isSanityConfigured) return true
  try {
    const slugs = await catalogSlugs()
    return (section === 'products' ? slugs.products : slugs.collections).has(slug)
  } catch {
    return true
  }
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl
  if (pathname.startsWith('/products/') || pathname.startsWith('/collections/')) {
    const slug = cleanSlug(pathname)
    // A link carrying stray spaces (from a slug typed with one) moves to the clean address.
    if (slug !== null && slug !== decodeURIComponent(pathname.split('/')[2] ?? '')) {
      const url = request.nextUrl.clone()
      url.pathname = `/${pathname.split('/')[1]}/${encodeURIComponent(slug)}`
      return NextResponse.redirect(url, 308)
    }
    if (await catalogPageExists(pathname, slug)) return NextResponse.next()
    // No such route exists, so the app's not-found page renders with a 404 status.
    return NextResponse.rewrite(new URL('/_catalog-not-found', request.url))
  }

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
// Product and collection pages are included only for the 404 check above.
export const config = {
  matcher: ['/login', '/reset-password', '/account/:path*', '/auth/:path*', '/admin/:path*', '/studio/:path*', '/products/:slug', '/collections/:slug'],
}
