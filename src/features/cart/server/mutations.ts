import 'server-only'

import crypto from 'node:crypto'
import { cookies } from 'next/headers'
import { mobileContext } from '@/lib/mobile-context'

import { getDatabase, hasDatabaseConfig } from '@/lib/database/postgres'
import { getStorefrontCatalog } from '@/features/catalog/server/storefront'
import { MAX_CART_LINES, resolveVariant } from '@/features/cart/model'
import type { StoredCartLine } from '@/features/cart/model'

export const CART_COOKIE = 'commerce_cart_key'
const NOT_CONFIGURED = 'Database cart is not configured.'
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// The database is a network hop away, so every function here is shaped around round
// trips: a read is one query, a change is one cart lookup plus one statement that
// makes the change and returns the whole cart. Prices come from the cached catalog
// (refreshed whenever Studio publishes); checkout re-checks them live before payment.

export interface ServerCartResult {
  ok: boolean
  message: string
  lines: StoredCartLine[]
}

const notConfigured = (): ServerCartResult => ({ ok: false, message: NOT_CONFIGURED, lines: [] })
const done = (lines: StoredCartLine[]): ServerCartResult => ({ ok: true, message: '', lines })

async function issueCartKey() {
  const key = crypto.randomUUID()
  const mobile = mobileContext.getStore()
  if (mobile) { mobile.cartKey = key; return key }
  const store = await cookies()
  store.set(CART_COOKIE, key, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 30,
  })
  return key
}

/** Reads the cart key without creating one. Returns null for missing or malformed cookies. */
export async function readCartKey() {
  const mobile = mobileContext.getStore()
  if (mobile) return mobile.cartKey
  const key = (await cookies()).get(CART_COOKIE)?.value
  return key && UUID_PATTERN.test(key) ? key : null
}

/**
 * The visitor's open cart id, creating the cart (and its cookie) on first use. A cart
 * that already became an order is left alone and a fresh one is started.
 */
async function openCartId() {
  const sql = getDatabase()
  const key = (await readCartKey()) ?? await issueCartKey()
  const [cart] = await sql<{ id: string; status: string }[]>`
    INSERT INTO commerce_carts (cart_key) VALUES (${key})
    ON CONFLICT (cart_key) DO UPDATE SET updated_at = now()
    RETURNING id, status`
  if (cart.status === 'open') return cart.id
  const [fresh] = await sql<{ id: string }[]>`
    INSERT INTO commerce_carts (cart_key) VALUES (${await issueCartKey()}) RETURNING id`
  return fresh.id
}

function snapshot(match: NonNullable<ReturnType<typeof resolveVariant>>) {
  return {
    productName: match.product.name,
    variantLabel: match.variant.label,
    slug: match.product.slug,
  }
}

const toLines = (rows: Array<{ sku: string; quantity: number | string }>): StoredCartLine[] =>
  rows.map((row) => ({ sku: row.sku, quantity: Number(row.quantity) }))

/** One query, and none at all for a visitor who has never added anything. */
export async function getServerCart(): Promise<ServerCartResult> {
  if (!hasDatabaseConfig()) return notConfigured()
  const key = await readCartKey()
  if (!key) return done([])
  const rows = await getDatabase()<{ sku: string; quantity: number }[]>`
    SELECT i.sku, i.quantity
    FROM commerce_carts c JOIN commerce_cart_items i ON i.cart_id = c.id
    WHERE c.cart_key = ${key} AND c.status = 'open'
    ORDER BY i.id`
  return done(toLines(rows))
}

export async function addServerCartItem(sku: string, quantity = 1): Promise<ServerCartResult> {
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
    return { ok: false, message: 'Choose a valid quantity.', lines: [] }
  }
  if (!hasDatabaseConfig()) return notConfigured()
  const [{ products: shopProducts }, cartId] = await Promise.all([getStorefrontCatalog(), openCartId()])
  const match = resolveVariant(shopProducts, sku)
  if (!match?.variant.active) return { ok: false, message: 'This selected pack is unavailable.', lines: [] }

  // Stock check, upsert and the resulting cart in a single statement. Every part of a
  // statement sees the same snapshot, so the outer read takes the changed row from
  // `changed` and every other row from the table.
  const sql = getDatabase()
  const [result] = await sql<{ blocked: boolean; full: boolean; lines: StoredCartLine[] }[]>`
    WITH blocked AS (
      SELECT 1 FROM commerce_inventory
      WHERE sku = ${sku} AND (NOT active OR quantity_available <= quantity_reserved)
    ),
    full_cart AS (
      SELECT 1 WHERE (SELECT count(*) FROM commerce_cart_items WHERE cart_id = ${cartId} AND sku <> ${sku}) >= ${MAX_CART_LINES}
    ),
    changed AS (
      INSERT INTO commerce_cart_items (cart_id, sku, quantity, unit_price_minor, currency, product_snapshot)
      SELECT ${cartId}::bigint, ${sku}::text, ${quantity}::int, ${Math.round(match.variant.price * 100)}::bigint, 'INR', ${sql.json(snapshot(match))}::jsonb
      WHERE NOT EXISTS (SELECT 1 FROM blocked) AND NOT EXISTS (SELECT 1 FROM full_cart)
      ON CONFLICT (cart_id, sku) DO UPDATE SET
        quantity = LEAST(99, commerce_cart_items.quantity + EXCLUDED.quantity),
        unit_price_minor = EXCLUDED.unit_price_minor,
        product_snapshot = EXCLUDED.product_snapshot,
        updated_at = now()
      RETURNING id, sku, quantity
    ),
    lines AS (
      SELECT id, sku, quantity FROM changed
      UNION ALL
      SELECT id, sku, quantity FROM commerce_cart_items WHERE cart_id = ${cartId} AND sku <> ${sku}
    )
    SELECT EXISTS (SELECT 1 FROM blocked) AS blocked, EXISTS (SELECT 1 FROM full_cart) AS full,
      COALESCE((SELECT json_agg(json_build_object('sku', sku, 'quantity', quantity) ORDER BY id) FROM lines), '[]'::json) AS lines`
  if (result.blocked) return { ok: false, message: 'This selected pack is unavailable.', lines: [] }
  if (result.full) return { ok: false, message: `Your cart can hold up to ${MAX_CART_LINES} different packs.`, lines: [] }
  return done(toLines(result.lines))
}

export async function setServerCartQuantity(sku: string, quantity: number): Promise<ServerCartResult> {
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
    return { ok: false, message: 'Choose a valid quantity.', lines: [] }
  }
  if (!hasDatabaseConfig()) return notConfigured()
  const cartId = await openCartId()
  const rows = await getDatabase()<{ sku: string; quantity: number }[]>`
    WITH changed AS (
      UPDATE commerce_cart_items SET quantity = ${quantity}, updated_at = now()
      WHERE cart_id = ${cartId} AND sku = ${sku}
      RETURNING id, sku, quantity
    )
    SELECT sku, quantity FROM (
      SELECT id, sku, quantity FROM changed
      UNION ALL
      SELECT id, sku, quantity FROM commerce_cart_items WHERE cart_id = ${cartId} AND sku <> ${sku}
    ) lines ORDER BY id`
  return done(toLines(rows))
}

export async function removeServerCartItem(sku: string): Promise<ServerCartResult> {
  if (!hasDatabaseConfig()) return notConfigured()
  const cartId = await openCartId()
  const rows = await getDatabase()<{ sku: string; quantity: number }[]>`
    WITH removed AS (DELETE FROM commerce_cart_items WHERE cart_id = ${cartId} AND sku = ${sku})
    SELECT sku, quantity FROM commerce_cart_items WHERE cart_id = ${cartId} AND sku <> ${sku} ORDER BY id`
  return done(toLines(rows))
}

export async function clearServerCart(): Promise<ServerCartResult> {
  if (!hasDatabaseConfig()) return notConfigured()
  const key = await readCartKey()
  if (!key) return done([])
  await getDatabase()`
    DELETE FROM commerce_cart_items
    WHERE cart_id = (SELECT id FROM commerce_carts WHERE cart_key = ${key} AND status = 'open')`
  return done([])
}

/** Replaces the server cart with the browser's copy (up to the cart's line limit) in one insert. */
export async function syncServerCart(lines: unknown): Promise<ServerCartResult> {
  if (!hasDatabaseConfig()) return notConfigured()
  const sql = getDatabase()
  const [{ products: shopProducts }, cartId] = await Promise.all([getStorefrontCatalog(), openCartId()])
  // A server action takes whatever is posted to it, not only what the browser's cart sends.
  const input: unknown[] = Array.isArray(lines) ? lines.slice(0, MAX_CART_LINES) : []
  const rows = input.flatMap((line) => {
    const { sku, quantity } = (line ?? {}) as Partial<Record<keyof StoredCartLine, unknown>>
    if (typeof sku !== 'string' || typeof quantity !== 'number' || !Number.isInteger(quantity) || quantity < 1 || quantity > 99) return []
    const match = resolveVariant(shopProducts, sku)
    if (!match?.variant.active) return []
    return [{
      cart_id: cartId,
      sku,
      quantity,
      unit_price_minor: Math.round(match.variant.price * 100),
      currency: 'INR',
      // sql.json, not JSON.stringify: a string would be stored as a JSON string, not an object.
      product_snapshot: sql.json(snapshot(match)),
    }]
  })
  return sql.begin(async (tx) => {
    await tx`DELETE FROM commerce_cart_items WHERE cart_id = ${cartId}`
    if (!rows.length) return done([])
    const inserted = await tx<{ sku: string; quantity: number }[]>`
      INSERT INTO commerce_cart_items ${tx(rows)}
      ON CONFLICT (cart_id, sku) DO NOTHING
      RETURNING sku, quantity`
    return done(toLines(inserted))
  })
}
