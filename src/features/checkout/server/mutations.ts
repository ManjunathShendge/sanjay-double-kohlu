import 'server-only'

import crypto from 'node:crypto'
import { cookies } from 'next/headers'

import { getMySqlPool, hasMySqlConfig } from '@/lib/database/mysql'
import { getFreshCartProducts } from '@/features/catalog/server/storefront'
import { resolveVariant } from '@/features/cart/model'
import type { RowDataPacket } from 'mysql2/promise'

interface CheckoutCartRow extends RowDataPacket {
  id: number
  status: string
}

interface CheckoutCartItemRow extends RowDataPacket {
  sku: string
  quantity: number
}

export async function createCheckoutDraft(
  lines: Array<{ sku: string; quantity: number }>,
) {
  if (!hasMySqlConfig()) {
    return { ok: false as const, message: 'Database checkout is not configured.' }
  }
  if (!lines.length) return { ok: false as const, message: 'The cart is empty.' }
  const shopProducts = await getFreshCartProducts(lines.map(line => line.sku))
  let subtotalMinor = 0
  for (const line of lines) {
    if (!Number.isInteger(line.quantity) || line.quantity < 1 || line.quantity > 99) {
      return { ok: false as const, message: 'A cart quantity is invalid.' }
    }
    const match = resolveVariant(shopProducts, line.sku)
    if (!match || !match.variant.active) {
      return { ok: false as const, message: 'An unavailable item is in the cart.' }
    }
    subtotalMinor += Math.round(match.variant.price * 100) * line.quantity
  }

  const pool = getMySqlPool()
  const store = await cookies()
  const cartKey = store.get('commerce_cart_key')?.value
  if (!cartKey) return { ok: false as const, message: 'Could not resolve the current cart.' }

  const connection = await pool.getConnection()
  try {
    await connection.beginTransaction()
    const [cartRows] = await connection.query<CheckoutCartRow[]>(
      'SELECT id, status FROM commerce_carts WHERE cart_key = ? FOR UPDATE',
      [cartKey],
    )
    const cart = cartRows[0]
    if (!cart || cart.status !== 'open') {
      await connection.rollback()
      return { ok: false as const, message: 'Could not resolve the current cart.' }
    }

    const [cartItems] = await connection.query<CheckoutCartItemRow[]>(
      'SELECT sku, quantity FROM commerce_cart_items WHERE cart_id = ? ORDER BY sku',
      [cart.id],
    )
    const expected = [...cartItems].sort((a, b) => a.sku.localeCompare(b.sku))
    const supplied = [...lines].sort((a, b) => a.sku.localeCompare(b.sku))
    if (expected.length !== supplied.length || expected.some((line, index) =>
      line.sku !== supplied[index].sku || Number(line.quantity) !== supplied[index].quantity)) {
      await connection.rollback()
      return { ok: false as const, message: 'The cart changed. Review it and try again.' }
    }

    const draftId = crypto.randomUUID()
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000)
    await connection.query(
      `INSERT INTO commerce_checkout_drafts
        (id, cart_id, subtotal_minor, expires_at)
       VALUES (?, ?, ?, ?)`,
      [draftId, cart.id, subtotalMinor, expiresAt],
    )
    await connection.commit()
    return { ok: true as const, draftId, expiresAt: expiresAt.toISOString(), subtotalMinor }
  } catch (error) {
    await connection.rollback()
    throw error
  } finally {
    connection.release()
  }
}
