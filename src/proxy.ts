import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { getAuthConfig } from '@/lib/auth/config'
import { apiVersion, dataset, isSanityConfigured, projectId } from '@/sanity/env'

// Product and collection pages stream, so a notFound() inside them cannot set a 404 status.
// Unknown slugs are answered here instead, before rendering starts, so old or mistyped links
// (including Shopify-era ones Google still knows) get a real 404 rather than an error.
const SLUGS_QUERY = `{"products": *[_type == "product" && defined(slug.current)].slug.current, "collections": *[_type == "collection" && defined(slug.current)].slug.current}`

// Old Shopify collection handles (from the Shopify admin list) and where each now lives.
// Handles that match a new collection exactly need no entry. They redirect here rather than
// in next.config.ts, because on Netlify the proxy answers before config redirects run.
const SHOPIFY_COLLECTIONS: Record<string, string> = {
  frontpage: '/',
  'home-page': '/',
  'wooden-cold-press-oils': '/collections/wooden-cold-pressed-oils',
  'fruit-plant-oils': '/collections/specialty-oils',
  'seed-oils': '/collections/specialty-oils',
  'nut-oils': '/collections/specialty-oils',
  'ayurvedic-oils': '/collections/all',
  'sunflower-refined-oil': '/collections/refined-oils',
  'soyabean-refined': '/collections/refined-oils',
  'groundnut-refined-oil': '/collections/refined-oils',
  'cream-ghee': '/collections/desi-ghee',
  'buffalo-ghee': '/collections/desi-ghee',
  'desi-cow-ghee': '/collections/desi-ghee',
  'a2-cow-ghee': '/collections/desi-ghee',
  'bilona-ghee': '/collections/desi-ghee',
  // The spices range is not in the shop yet.
  ...Object.fromEntries(
    ['sambhar-masala', 'peri-peri-masala', 'lal-mirch-powder', 'kitchen-king-masala', 'kashmiri-lal-mirch-powder', 'jeera-sabut',
      'haldi-powder', 'garam-masala', 'dhaniya-powder', 'chana-masala', 'chaat-masala'].map((handle) => [handle, '/collections/all']),
  ),
}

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
    const shopifyTarget = pathname.startsWith('/collections/') && slug !== null ? SHOPIFY_COLLECTIONS[slug] : undefined
    if (shopifyTarget) return NextResponse.redirect(new URL(shopifyTarget, request.url), 308)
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
