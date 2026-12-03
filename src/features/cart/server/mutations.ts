import 'server-only'

import crypto from 'node:crypto'
import { cookies } from 'next/headers'
import type { PoolConnection, RowDataPacket } from 'mysql2/promise'

import { getMySqlPool, hasMySqlConfig } from '@/lib/database/mysql'
import { getFreshCartProducts } from '@/features/catalog/server/storefront'
import { resolveVariant } from '@/features/cart/model'
import type { StoredCartLine } from '@/features/cart/model'

export const CART_COOKIE = 'commerce_cart_key'

export interface ServerCartResult {
  ok: boolean
  message: string
  lines: StoredCartLine[]
}

interface CartRow extends RowDataPacket { id: number }
interface CartItemRow extends RowDataPacket { sku: string; quantity: number }
interface InventoryRow extends RowDataPacket {
  quantity_available: number
  quantity_reserved: number
  active: number
}

async function cartKey() {
  const store = await cookies()
  let key = store.get(CART_COOKIE)?.value
  if (!key) {
    key = crypto.randomUUID()
    store.set(CART_COOKIE, key, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 24 * 30,
    })
  }
  return key
}

async function ensureCart(connection: PoolConnection, key: string) {
  await connection.query(
    'INSERT INTO commerce_carts (cart_key) VALUES (?) ON DUPLICATE KEY UPDATE updated_at = CURRENT_TIMESTAMP',
    [key],
  )
  const [rows] = await connection.query<CartRow[]>(
    'SELECT id FROM commerce_carts WHERE cart_key = ?',
    [key],
  )
  return rows[0]?.id
}

export async function getServerCart(): Promise<ServerCartResult> {
  if (!hasMySqlConfig()) return { ok: false, message: 'Database cart is not configured.', lines: [] }
  const pool = getMySqlPool()
  const key = await cartKey()
  const connection = await pool.getConnection()
  try {
    const cartId = await ensureCart(connection, key)
    if (!cartId) return { ok: false, message: 'Could not open cart.', lines: [] }
    const [rows] = await connection.query<CartItemRow[]>(
      'SELECT sku, quantity FROM commerce_cart_items WHERE cart_id = ? ORDER BY id',
      [cartId],
    )
    return { ok: true, message: '', lines: rows.map((row) => ({ sku: row.sku, quantity: Number(row.quantity) })) }
  } finally {
    connection.release()
  }
}

export async function addServerCartItem(sku: string, quantity = 1): Promise<ServerCartResult> {
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
    return { ok: false, message: 'Choose a valid quantity.', lines: [] }
  }
  const shopProducts = await getFreshCartProducts([sku])
  const match = resolveVariant(shopProducts, sku)
  if (!match?.variant.active) return { ok: false, message: 'This selected pack is unavailable.', lines: [] }
  if (!hasMySqlConfig()) return { ok: false, message: 'Database cart is not configured.', lines: [] }

  const pool = getMySqlPool()
  const key = await cartKey()
  const connection = await pool.getConnection()
  try {
    await connection.beginTransaction()
    const cartId = await ensureCart(connection, key)
    if (!cartId) throw new Error('Could not open cart.')

    const [inventoryRows] = await connection.query<InventoryRow[]>(
      'SELECT quantity_available, quantity_reserved, active FROM commerce_inventory WHERE sku = ?',
      [sku],
    )
    if (inventoryRows[0] && (!inventoryRows[0].active || inventoryRows[0].quantity_available <= inventoryRows[0].quantity_reserved)) {
      await connection.rollback()
      return { ok: false, message: 'This selected pack is unavailable.', lines: [] }
    }

    await connection.query(
      `INSERT INTO commerce_cart_items
        (cart_id, sku, quantity, unit_price_minor, currency, product_snapshot)
       VALUES (?, ?, ?, ?, 'INR', CAST(? AS JSON))
       ON DUPLICATE KEY UPDATE quantity = LEAST(99, quantity + VALUES(quantity)), unit_price_minor = VALUES(unit_price_minor), product_snapshot = VALUES(product_snapshot), updated_at = CURRENT_TIMESTAMP`,
      [cartId, sku, quantity, Math.round(match.variant.price * 100), JSON.stringify({
        productName: match.product.name,
        variantLabel: match.variant.label,
        slug: match.product.slug,
      })],
    )
    await connection.commit()
    return getServerCart()
  } catch (error) {
    await connection.rollback()
    throw error
  } finally {
    connection.release()
  }
}

export async function setServerCartQuantity(sku: string, quantity: number): Promise<ServerCartResult> {
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
    return { ok: false, message: 'Choose a valid quantity.', lines: [] }
  }
  if (!hasMySqlConfig()) return { ok: false, message: 'Database cart is not configured.', lines: [] }
  const pool = getMySqlPool()
  const key = await cartKey()
  const connection = await pool.getConnection()
  try {
    const cartId = await ensureCart(connection, key)
    if (!cartId) return { ok: false, message: 'Could not open cart.', lines: [] }
    await connection.query(
      'UPDATE commerce_cart_items SET quantity = ? WHERE cart_id = ? AND sku = ?',
      [quantity, cartId, sku],
    )
  } finally {
    connection.release()
  }
  return getServerCart()
}

export async function removeServerCartItem(sku: string): Promise<ServerCartResult> {
  if (!hasMySqlConfig()) return { ok: false, message: 'Database cart is not configured.', lines: [] }
  const pool = getMySqlPool()
  const key = await cartKey()
  const connection = await pool.getConnection()
  try {
    const cartId = await ensureCart(connection, key)
    if (cartId) await connection.query('DELETE FROM commerce_cart_items WHERE cart_id = ? AND sku = ?', [cartId, sku])
  } finally {
    connection.release()
  }
  return getServerCart()
}

export async function clearServerCart(): Promise<ServerCartResult> {
  if (!hasMySqlConfig()) return { ok: false, message: 'Database cart is not configured.', lines: [] }
  const pool = getMySqlPool()
  const key = await cartKey()
  const connection = await pool.getConnection()
  try {
    const cartId = await ensureCart(connection, key)
    if (cartId) await connection.query('DELETE FROM commerce_cart_items WHERE cart_id = ?', [cartId])
  } finally {
    connection.release()
  }
  return getServerCart()
}

export async function syncServerCart(lines: StoredCartLine[]): Promise<ServerCartResult> {
  if (!hasMySqlConfig()) return { ok: false, message: 'Database cart is not configured.', lines: [] }
  const shopProducts = await getFreshCartProducts(lines.map(line => line.sku))
  const pool = getMySqlPool()
  const key = await cartKey()
  const connection = await pool.getConnection()
  try {
    await connection.beginTransaction()
    const cartId = await ensureCart(connection, key)
    if (!cartId) throw new Error('Could not open cart.')
    await connection.query('DELETE FROM commerce_cart_items WHERE cart_id = ?', [cartId])

    for (const line of lines) {
      if (!Number.isInteger(line.quantity) || line.quantity < 1 || line.quantity > 99) continue
      const match = resolveVariant(shopProducts, line.sku)
      if (!match?.variant.active) continue
      await connection.query(
        `INSERT INTO commerce_cart_items
          (cart_id, sku, quantity, unit_price_minor, currency, product_snapshot)
         VALUES (?, ?, ?, ?, 'INR', CAST(? AS JSON))`,
        [cartId, line.sku, line.quantity, Math.round(match.variant.price * 100), JSON.stringify({
          productName: match.product.name,
          variantLabel: match.variant.label,
          slug: match.product.slug,
        })],
      )
    }
    await connection.commit()
  } catch (error) {
    await connection.rollback()
    throw error
  } finally {
    connection.release()
  }
  return getServerCart()
}
