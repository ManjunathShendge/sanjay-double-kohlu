import 'server-only'

import crypto from 'node:crypto'
import { cookies } from 'next/headers'

import { getDatabase, hasDatabaseConfig, type Transaction } from '@/lib/database/postgres'
import { getFreshCartProducts } from '@/features/catalog/server/storefront'
import { resolveVariant } from '@/features/cart/model'
import type { StoredCartLine } from '@/features/cart/model'

export const CART_COOKIE = 'commerce_cart_key'
const NOT_CONFIGURED = 'Database cart is not configured.'
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export interface ServerCartResult {
  ok: boolean
  message: string
  lines: StoredCartLine[]
}

async function issueCartKey() {
  const key = crypto.randomUUID()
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
  const key = (await cookies()).get(CART_COOKIE)?.value
  return key && UUID_PATTERN.test(key) ? key : null
}

/** Opens the visitor's cart, starting a new one when the previous cart became an order. */
async function openCart(tx: Transaction) {
  const key = (await readCartKey()) ?? await issueCartKey()
  const [cart] = await tx<{ id: string; status: string }[]>`
    INSERT INTO commerce_carts (cart_key) VALUES (${key})
    ON CONFLICT (cart_key) DO UPDATE SET updated_at = now()
    RETURNING id, status`
  if (cart.status === 'open') return cart.id
  const [fresh] = await tx<{ id: string }[]>`
    INSERT INTO commerce_carts (cart_key) VALUES (${await issueCartKey()}) RETURNING id`
  return fresh.id
}

async function readLines(tx: Transaction, cartId: string): Promise<StoredCartLine[]> {
  const rows = await tx<{ sku: string; quantity: number }[]>`
    SELECT sku, quantity FROM commerce_cart_items WHERE cart_id = ${cartId} ORDER BY id`
  return rows.map((row) => ({ sku: row.sku, quantity: Number(row.quantity) }))
}

function snapshot(match: NonNullable<ReturnType<typeof resolveVariant>>) {
  return {
    productName: match.product.name,
    variantLabel: match.variant.label,
    slug: match.product.slug,
  }
}

async function withCart(work: (tx: Transaction, cartId: string) => Promise<void | ServerCartResult>): Promise<ServerCartResult> {
  if (!hasDatabaseConfig()) return { ok: false, message: NOT_CONFIGURED, lines: [] }
  return getDatabase().begin(async (tx) => {
    const cartId = await openCart(tx)
    const early = await work(tx, cartId)
    if (early) return early
    return { ok: true, message: '', lines: await readLines(tx, cartId) }
  })
}

export async function getServerCart(): Promise<ServerCartResult> {
  return withCart(async () => {})
}

export async function addServerCartItem(sku: string, quantity = 1): Promise<ServerCartResult> {
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
    return { ok: false, message: 'Choose a valid quantity.', lines: [] }
  }
  const shopProducts = await getFreshCartProducts([sku])
  const match = resolveVariant(shopProducts, sku)
  if (!match?.variant.active) return { ok: false, message: 'This selected pack is unavailable.', lines: [] }

  return withCart(async (tx, cartId) => {
    const [stock] = await tx<{ quantity_available: number; quantity_reserved: number; active: boolean }[]>`
      SELECT quantity_available, quantity_reserved, active FROM commerce_inventory WHERE sku = ${sku}`
    if (stock && (!stock.active || stock.quantity_available <= stock.quantity_reserved)) {
      return { ok: false, message: 'This selected pack is unavailable.', lines: [] }
    }
    await tx`
      INSERT INTO commerce_cart_items (cart_id, sku, quantity, unit_price_minor, currency, product_snapshot)
      VALUES (${cartId}, ${sku}, ${quantity}, ${Math.round(match.variant.price * 100)}, 'INR', ${tx.json(snapshot(match))})
      ON CONFLICT (cart_id, sku) DO UPDATE SET
        quantity = LEAST(99, commerce_cart_items.quantity + EXCLUDED.quantity),
        unit_price_minor = EXCLUDED.unit_price_minor,
        product_snapshot = EXCLUDED.product_snapshot,
        updated_at = now()`
  })
}

export async function setServerCartQuantity(sku: string, quantity: number): Promise<ServerCartResult> {
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
    return { ok: false, message: 'Choose a valid quantity.', lines: [] }
  }
  return withCart(async (tx, cartId) => {
    await tx`
      UPDATE commerce_cart_items SET quantity = ${quantity}, updated_at = now()
      WHERE cart_id = ${cartId} AND sku = ${sku}`
  })
}

export async function removeServerCartItem(sku: string): Promise<ServerCartResult> {
  return withCart(async (tx, cartId) => {
    await tx`DELETE FROM commerce_cart_items WHERE cart_id = ${cartId} AND sku = ${sku}`
  })
}

export async function clearServerCart(): Promise<ServerCartResult> {
  return withCart(async (tx, cartId) => {
    await tx`DELETE FROM commerce_cart_items WHERE cart_id = ${cartId}`
  })
}

export async function syncServerCart(lines: StoredCartLine[]): Promise<ServerCartResult> {
  if (!hasDatabaseConfig()) return { ok: false, message: NOT_CONFIGURED, lines: [] }
  const shopProducts = await getFreshCartProducts(lines.map(line => line.sku))
  return withCart(async (tx, cartId) => {
    await tx`DELETE FROM commerce_cart_items WHERE cart_id = ${cartId}`
    for (const line of lines) {
      if (!Number.isInteger(line.quantity) || line.quantity < 1 || line.quantity > 99) continue
      const match = resolveVariant(shopProducts, line.sku)
      if (!match?.variant.active) continue
      await tx`
        INSERT INTO commerce_cart_items (cart_id, sku, quantity, unit_price_minor, currency, product_snapshot)
        VALUES (${cartId}, ${line.sku}, ${line.quantity}, ${Math.round(match.variant.price * 100)}, 'INR', ${tx.json(snapshot(match))})
        ON CONFLICT (cart_id, sku) DO NOTHING`
    }
  })
}
