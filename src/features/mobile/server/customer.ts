import 'server-only'
import { getDatabase } from '@/lib/database/postgres'
import { normalizeCustomer, validateCustomer } from '@/features/checkout/model'

/** A problem with what the customer sent, safe to show them. Anything else stays private. */
export class CustomerInputError extends Error {}

export async function readCustomerProfile(id: string) {
  const [profile] = await getDatabase()`SELECT addresses, wishlist, marketing_consent AS "marketingConsent",
    notifications_read_at AS "notificationsReadAt" FROM commerce_customer_profiles WHERE customer_id = ${id}`
  return profile ?? { addresses: [], wishlist: [], marketingConsent: false, notificationsReadAt: null }
}

/** Patch individual fields so saving preferences cannot overwrite addresses or wishlist. */
export async function updateCustomerProfile(id: string, input: Record<string, unknown>) {
  const sql = getDatabase()
  await sql`INSERT INTO commerce_customer_profiles (customer_id) VALUES (${id}) ON CONFLICT DO NOTHING`
  if ('addresses' in input) {
    if (!Array.isArray(input.addresses) || input.addresses.length > 10) throw new CustomerInputError('Save up to 10 addresses.')
    const addresses = input.addresses.map((raw: unknown) => {
      const value = raw as Record<string, unknown> | null
      const address = normalizeCustomer(value)
      const errors = validateCustomer(address)
      if (Object.keys(errors).length) throw new CustomerInputError(Object.values(errors)[0])
      if (typeof value?.id !== 'string' || !/^[a-zA-Z0-9-]{1,80}$/.test(value.id)) throw new CustomerInputError('Invalid address.')
      return { ...address, id: value.id, isDefault: value.isDefault === true }
    })
    if (new Set(addresses.map(a => a.id)).size !== addresses.length || addresses.filter(a => a.isDefault).length > 1) throw new CustomerInputError('Choose one default address.')
    await sql`UPDATE commerce_customer_profiles SET addresses = ${sql.json(addresses)}, updated_at = now() WHERE customer_id = ${id}`
  }
  if ('wishlist' in input) {
    if (!Array.isArray(input.wishlist) || input.wishlist.length > 200 || input.wishlist.some(s => typeof s !== 'string' || !/^[a-z0-9-]{1,200}$/.test(s))) throw new CustomerInputError('Invalid wishlist.')
    await sql`UPDATE commerce_customer_profiles SET wishlist = ${sql.json([...new Set(input.wishlist)] as string[])}, updated_at = now() WHERE customer_id = ${id}`
  }
  if ('marketingConsent' in input) {
    if (typeof input.marketingConsent !== 'boolean') throw new CustomerInputError('Invalid preference.')
    await sql`UPDATE commerce_customer_profiles SET marketing_consent = ${input.marketingConsent}, updated_at = now() WHERE customer_id = ${id}`
  }
  if (input.markNotificationsRead === true) await sql`UPDATE commerce_customer_profiles SET notifications_read_at = now() WHERE customer_id = ${id}`
  return readCustomerProfile(id)
}

export async function readProductReviews(slug: string) {
  return getDatabase()`SELECT id::text, display_name AS name, rating, body, created_at AS "createdAt"
    FROM commerce_customer_reviews WHERE product_slug = ${slug} ORDER BY created_at DESC LIMIT 100`
}

export async function saveProductReview(customer: { id: string; name: string }, input: Record<string, unknown>) {
  const { slug, rating, body } = input
  if (typeof slug !== 'string' || slug.length > 200 || !Number.isInteger(rating) || Number(rating) < 1 || Number(rating) > 5 || typeof body !== 'string' || body.trim().length < 10 || body.length > 2000) throw new CustomerInputError('Choose a rating and write between 10 and 2,000 characters.')
  const sql = getDatabase()
  const [purchase] = await sql`SELECT o.id FROM commerce_orders o JOIN commerce_order_items i ON i.order_id = o.id
    WHERE o.customer_id = ${customer.id} AND o.status = 'paid' AND i.product_slug = ${slug} LIMIT 1`
  if (!purchase) throw new CustomerInputError('Reviews are available after purchasing this product with your account.')
  await sql`INSERT INTO commerce_customer_reviews (customer_id, product_slug, display_name, rating, body)
    VALUES (${customer.id}, ${slug}, ${customer.name.slice(0,100)}, ${Number(rating)}, ${body.trim()})
    ON CONFLICT (customer_id, product_slug) DO UPDATE SET rating = EXCLUDED.rating, body = EXCLUDED.body, created_at = now()`
  return { ok: true }
}
