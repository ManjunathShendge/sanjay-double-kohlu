import crypto from 'node:crypto'
import { createClient } from '@supabase/supabase-js'
import { getAuthConfig } from '@/lib/auth/config'
import { mobileContext, type MobileContext } from '@/lib/mobile-context'
import { getStorefrontCatalog, getFreshCartProducts } from '@/features/catalog/server/storefront'
import { selectCatalog } from '@/features/catalog/model'
import { getProduct } from '@/features/catalog/server/queries'
import { getServerCart, addServerCartItem, setServerCartQuantity, removeServerCartItem } from '@/features/cart/server/mutations'
import { resolveVariant } from '@/features/cart/model'
import { quoteCart } from '@/features/promotions/server/promotions'
import { SHIPPING_FLAT_MINOR } from '@/features/orders/model'
import { startCheckout } from '@/features/checkout/server/mutations'
import { getViewableOrder } from '@/features/orders/server/queries'
import { linkGuestOrders, lookupGuestOrder } from '@/features/orders/server/guest-orders'
import { checkPincodeAction } from '@/features/shipping/actions'
import { getSoldOutSkusAction } from '@/features/inventory/actions'
import { getStorefrontSettings, getPage, getPosts, getPost } from '@/features/content/server/queries'
import { faqGroups } from '@/features/content/faqs'
import { publishedFetchOptions } from '@/sanity/lib/live'
import { submitEnquiry } from '@/features/content/server/enquiries'
import { readCustomerProfile, updateCustomerProfile, readProductReviews, saveProductReview } from '@/features/mobile/server/customer'
import { getDatabase } from '@/lib/database/postgres'

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
class ApiError extends Error { constructor(message: string, public status = 400) { super(message) } }

async function context(request: Request): Promise<MobileContext> {
  const cartKey = request.headers.get('x-cart-key')
  const orderKey = request.headers.get('x-order-key')
  if ((cartKey && !uuid.test(cartKey)) || (orderKey && !uuid.test(orderKey))) throw new ApiError('Invalid shopping session.')
  let customer: MobileContext['customer'] = null
  const authorization = request.headers.get('authorization')
  if (authorization) {
    if (!/^Bearer \S+$/.test(authorization)) throw new ApiError('Please sign in again.', 401)
    const config = getAuthConfig()
    if (!config.ready) throw new ApiError('Sign in is temporarily unavailable.', 503)
    const auth = createClient(config.url, config.key, { auth: { persistSession: false, autoRefreshToken: false } })
    const { data: { user }, error } = await auth.auth.getUser(authorization.slice(7))
    if (error || !user) throw new ApiError('Please sign in again.', 401)
    customer = { id: user.id, name: typeof user.user_metadata.full_name === 'string' ? user.user_metadata.full_name : 'Customer',
      email: user.email ?? '', emailVerified: Boolean(user.email_confirmed_at), createdAt: user.created_at,
      signInMethod: user.app_metadata.provider === 'google' ? 'Google' : 'Email and password' }
  }
  return { cartKey: cartKey ?? crypto.randomUUID(), orderKey, customer }
}

async function readBody(request: Request): Promise<Record<string, unknown>> {
  if (!request.headers.get('content-type')?.includes('application/json')) throw new ApiError('Send JSON.', 415)
  const reader = request.body?.getReader()
  if (!reader) throw new ApiError('Missing request body.')
  const chunks: Uint8Array[] = []; let size = 0
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    size += value.byteLength
    if (size > 65536) { await reader.cancel(); throw new ApiError('Request too large.', 413) }
    chunks.push(value)
  }
  try {
    const data: unknown = JSON.parse(Buffer.concat(chunks).toString('utf8'))
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error()
    return data as Record<string, unknown>
  } catch { throw new ApiError('Invalid JSON.') }
}

async function cartQuote(code: unknown) {
  const cart = await getServerCart()
  if (!cart.ok) throw new ApiError('Shopping is temporarily unavailable. Please try again.', 503)
  if (!cart.lines.length) return { ...cart, items: [], subtotalMinor: 0, shippingMinor: 0, totalMinor: 0, deductions: [], couponError: null }
  const products = await getFreshCartProducts(cart.lines.map(l => l.sku))
  const soldOut = await getSoldOutSkusAction(cart.lines.map(l => l.sku))
  const items = cart.lines.map(line => {
    const match = resolveVariant(products, line.sku)
    return { ...line, product: match?.product ?? null, variant: match?.variant ?? null,
      available: Boolean(match?.variant.active) && !soldOut.includes(line.sku) }
  })
  const subtotalMinor = items.reduce((sum, i) => sum + Math.round((i.variant?.price ?? 0) * 100) * i.quantity, 0)
  const quote = await quoteCart(cart.lines, code)
  if (!quote) throw new ApiError('Could not refresh prices. Please try again.', 503)
  return { ...cart, items, subtotalMinor, shippingMinor: SHIPPING_FLAT_MINOR, ...quote,
    totalMinor: subtotalMinor + SHIPPING_FLAT_MINOR - quote.itemDiscountMinor - quote.shippingDiscountMinor }
}

async function handle(request: Request, route: { params: Promise<{ path: string[] }> }) {
  try {
    const { path } = await route.params
    const ctx = await context(request)
    return await mobileContext.run(ctx, async () => {
      const url = new URL(request.url)
      const key = path.join('/')
      const body = request.method === 'POST' ? await readBody(request) : {}
      const requireCustomer = () => {
        if (!ctx.customer) throw new ApiError('Please sign in to continue.', 401)
        return ctx.customer
      }
      let data: unknown
      if (request.method === 'GET') {
        if (key === 'session') data = { ok: true }
        else if (key === 'catalog') {
          const catalog = await getStorefrontCatalog()
          data = { ...selectCatalog(catalog.products, url.searchParams, 20), collections: catalog.collections }
        } else if (path[0] === 'products' && path.length === 2) {
          const [{ products }, detail] = await Promise.all([getStorefrontCatalog(), getProduct(path[1], publishedFetchOptions)])
          const product = products.find(p => p.slug === path[1])
          if (!product) throw new ApiError('This product is no longer available.', 404)
          data = { product, detail, soldOut: await getSoldOutSkusAction(product.variants.map(v => v.sku)),
            related: products.filter(p => p.id !== product.id && p.collectionIds.some(id => product.collectionIds.includes(id))).slice(0,4) }
        } else if (key === 'cart') data = await cartQuote(url.searchParams.get('coupon') ?? '')
        else if (key === 'delivery') data = await checkPincodeAction(url.searchParams.get('pincode'), url.searchParams.get('product') ?? undefined)
        else if (key === 'settings') data = await getStorefrontSettings()
        // Same answers as the website's FAQ page.
        else if (key === 'faqs') data = faqGroups.flatMap(g => g.items.map((faq, i) => ({ _id: `${g.id}-${i}`, ...faq })))
        else if (key === 'posts') data = await getPosts(publishedFetchOptions, Math.max(1, Math.min(10000, Number(url.searchParams.get('page')) || 1)))
        else if (path[0] === 'pages' && path.length === 2) data = await getPage(path[1], publishedFetchOptions)
        else if (path[0] === 'posts' && path.length === 2) data = await getPost(path[1], publishedFetchOptions)
        else if (path[0] === 'reviews' && path.length === 2) data = await readProductReviews(path[1])
        else if (key === 'profile') data = await readCustomerProfile(requireCustomer().id)
        else if (key === 'orders' || key === 'notifications') {
          const customer = requireCustomer()
          const page = Math.max(1, Math.min(10000, Number(url.searchParams.get('page')) || 1))
          if (page === 1) await linkGuestOrders(customer)
          data = await getDatabase()`SELECT order_number AS "orderNumber", status, fulfilment_status AS fulfilment,
            total_minor::float8 AS "totalMinor", created_at AS "createdAt", updated_at AS "updatedAt",
            expected_delivery_on::text AS "expectedOn", revised_delivery_on::text AS "revisedOn"
            FROM commerce_orders WHERE customer_id = ${customer.id} ORDER BY created_at DESC LIMIT 20 OFFSET ${(page-1)*20}`
        } else if (path[0] === 'orders' && path.length === 2) {
          data = await getViewableOrder(path[1])
          if (!data) throw new ApiError('Order not found for this account or device.', 404)
        } else throw new ApiError('Not found.', 404)
      } else {
        if (key === 'cart') {
          const sku = body.sku
          if (typeof sku !== 'string' || !/^[A-Z0-9-]{1,191}$/.test(sku)) throw new ApiError('Invalid product.')
          const existing = await getServerCart()
          if (body.action === 'add' && existing.lines.length >= 50 && !existing.lines.some(l => l.sku === sku)) throw new ApiError('Your cart can hold up to 50 different packs.')
          const result = body.action === 'add' ? await addServerCartItem(sku, Number(body.quantity))
            : body.action === 'set' ? await setServerCartQuantity(sku, Number(body.quantity))
            : body.action === 'remove' ? await removeServerCartItem(sku) : null
          if (!result) throw new ApiError('Unknown cart action.')
          if (!result.ok) throw new ApiError(result.message)
          data = await cartQuote(body.coupon ?? '')
        } else if (key === 'checkout') {
          const cart = await getServerCart()
          if (!cart.ok) throw new ApiError('Could not load your cart.', 503)
          data = await startCheckout(body.customer, cart.lines, { couponCode: body.couponCode, expectedTotalMinor: body.expectedTotalMinor, paymentMethod: body.paymentMethod, consent: body.consent })
        } else if (key === 'orders/lookup') {
          // The key lets this device open the order, as if it had placed it.
          const result = await lookupGuestOrder({ orderNumber: body.orderNumber, contact: body.contact, consent: body.consent })
          data = result.ok ? { ok: true, orderNumber: result.orderNumber, orderKey: result.accessKey } : result
        } else if (key === 'profile') {
          try { data = await updateCustomerProfile(requireCustomer().id, body) }
          catch (error) { if (error instanceof ApiError) throw error; throw new ApiError(error instanceof Error ? error.message : 'Could not save profile.') }
        } else if (key === 'reviews') {
          try { data = await saveProductReview(requireCustomer(), body) }
          catch (error) { if (error instanceof ApiError) throw error; throw new ApiError(error instanceof Error ? error.message : 'Could not save review.') }
        } else if (key === 'account/delete') {
          if (body.confirmation !== 'DELETE') throw new ApiError('Type DELETE to confirm.')
          // Cascades to the profile and reviews; orders keep their records with customer_id set to NULL.
          await getDatabase()`DELETE FROM auth.users WHERE id = ${requireCustomer().id}`
          data = { ok: true }
        } else if (key === 'enquiries') {
          const form = new FormData()
          for (const field of ['name','email','phone','topic','message','company']) if (typeof body[field] === 'string') form.set(field, body[field])
          if (body.consent === true) form.set('consent', 'on')
          data = await submitEnquiry({ status: 'idle', message: '' }, form)
        } else throw new ApiError('Not found.', 404)
      }
      return Response.json(data, { headers: { 'Cache-Control': 'no-store', 'X-Cart-Key': ctx.cartKey, 'Vary': 'Authorization, X-Cart-Key, X-Order-Key' } })
    })
  } catch (error) {
    // Do not send database/provider errors or credentials to the app.
    if (!(error instanceof ApiError)) console.error('[mobile-api]', error instanceof Error ? error.name : 'UnknownError')
    return Response.json({ message: error instanceof ApiError ? error.message : 'Something went wrong. Please try again.' },
      { status: error instanceof ApiError ? error.status : 503, headers: { 'Cache-Control': 'no-store' } })
  }
}
export const GET = handle
export const POST = handle
