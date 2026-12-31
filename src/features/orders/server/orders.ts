import 'server-only'

import { cookies } from 'next/headers'
import { mobileContext } from '@/lib/mobile-context'

import { getDatabase, type Transaction } from '@/lib/database/postgres'

const RECENT_ORDERS_COOKIE = 'commerce_recent_orders'
const RECENT_ORDERS_LIMIT = 10
export const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** Order IDs this browser started, so guests can view their own confirmation page. */
export async function readRecentOrderIds() {
  if (mobileContext.getStore()) return []
  const value = (await cookies()).get(RECENT_ORDERS_COOKIE)?.value ?? ''
  return value.split('.').filter((id) => UUID_PATTERN.test(id)).slice(0, RECENT_ORDERS_LIMIT)
}

export async function rememberOrder(orderId: string) {
  if (mobileContext.getStore()) return
  const ids = [orderId, ...(await readRecentOrderIds()).filter((id) => id !== orderId)].slice(0, RECENT_ORDERS_LIMIT)
  ;(await cookies()).set(RECENT_ORDERS_COOKIE, ids.join('.'), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 30,
  })
}

/** Returns held stock to inventory and closes an unpaid order. */
export async function releaseOrder(tx: Transaction, orderId: string, status: 'cancelled' | 'expired') {
  const items = await tx<{ sku: string; quantity: number }[]>`
    SELECT sku, quantity FROM commerce_order_items
    WHERE order_id = ${orderId} AND reserved
    ORDER BY sku`
  for (const item of items) {
    await tx`
      UPDATE commerce_inventory
      SET quantity_reserved = GREATEST(0, quantity_reserved - ${item.quantity}), updated_at = now()
      WHERE sku = ${item.sku}`
  }
  await tx`UPDATE commerce_order_items SET reserved = FALSE WHERE order_id = ${orderId}`
  await tx`
    UPDATE commerce_promotion_redemptions SET status = 'released', updated_at = now()
    WHERE order_id = ${orderId} AND status = 'reserved'`
  await tx`
    UPDATE commerce_orders SET status = ${status}, updated_at = now()
    WHERE id = ${orderId} AND status = 'pending_payment'`
}

/** Expires unpaid orders whose payment window has passed. Runs before each new checkout. */
export async function expireStaleOrders(tx: Transaction) {
  const stale = await tx<{ id: string }[]>`
    SELECT id FROM commerce_orders
    WHERE status = 'pending_payment' AND expires_at < now()
    ORDER BY expires_at
    LIMIT 50
    FOR UPDATE SKIP LOCKED`
  for (const order of stale) await releaseOrder(tx, order.id, 'expired')
}

export async function cancelUnpaidOrder(orderId: string) {
  await getDatabase().begin((tx) => releaseOrder(tx, orderId, 'cancelled'))
}

/**
 * Confirms a cash on delivery order inside its checkout transaction, right after its
 * stock and offer uses were held: they are taken for good, as for a paid order.
 */
export async function confirmCodOrder(tx: Transaction, orderId: string) {
  const items = await tx<{ sku: string; quantity: number }[]>`
    SELECT sku, quantity FROM commerce_order_items
    WHERE order_id = ${orderId} AND reserved
    ORDER BY sku`
  for (const item of items) {
    await tx`
      UPDATE commerce_inventory SET
        quantity_available = quantity_available - ${item.quantity},
        quantity_reserved = quantity_reserved - ${item.quantity},
        updated_at = now()
      WHERE sku = ${item.sku}`
  }
  await tx`UPDATE commerce_order_items SET reserved = FALSE WHERE order_id = ${orderId}`
  await tx`
    UPDATE commerce_promotion_redemptions SET status = 'redeemed', updated_at = now()
    WHERE order_id = ${orderId} AND status = 'reserved'`
  const [order] = await tx<{ cart_id: string | null }[]>`
    UPDATE commerce_orders SET
      status = 'paid',
      paid_at = now(),
      expected_delivery_on = CASE WHEN delivery_days IS NULL THEN NULL
        ELSE (now() AT TIME ZONE 'Asia/Kolkata')::date + delivery_days END,
      updated_at = now()
    WHERE id = ${orderId} AND status = 'pending_payment' AND payment_method = 'cod'
    RETURNING cart_id`
  if (order?.cart_id) {
    await tx`UPDATE commerce_carts SET status = 'converted', updated_at = now() WHERE id = ${order.cart_id}`
  }
}

export type MarkPaidResult =
  | { found: false }
  | { found: true; orderNumber: string; alreadyPaid: boolean }

/**
 * Records a verified, captured payment. Safe to call repeatedly from both the
 * checkout callback and the webhook. Late, duplicate or short-stock payments are
 * still recorded as paid but flagged for staff review rather than lost.
 */
export async function markOrderPaid(input: {
  razorpayOrderId: string
  razorpayPaymentId: string
  amountMinor: number
  /** Razorpay's currency code; missing from older webhook payloads. */
  currency?: string
}): Promise<MarkPaidResult> {
  return getDatabase().begin(async (tx) => {
    const [order] = await tx<{
      id: string
      order_number: string
      status: string
      total_minor: string
      razorpay_payment_id: string | null
      cart_id: string | null
    }[]>`
      SELECT id, order_number, status, total_minor, razorpay_payment_id, cart_id
      FROM commerce_orders WHERE razorpay_order_id = ${input.razorpayOrderId}
      FOR UPDATE`
    if (!order) return { found: false as const }

    if (order.status === 'paid') {
      if (order.razorpay_payment_id !== input.razorpayPaymentId) {
        await tx`
          UPDATE commerce_orders SET needs_review = TRUE,
            review_reason = concat_ws('; ', review_reason, ${`Second payment ${input.razorpayPaymentId} received for an already paid order`}::text),
            updated_at = now()
          WHERE id = ${order.id}`
      }
      return { found: true as const, orderNumber: order.order_number, alreadyPaid: true }
    }

    const reasons: string[] = []
    if (order.status !== 'pending_payment') reasons.push(`Payment arrived after the order was ${order.status}`)
    if (Number(order.total_minor) !== input.amountMinor) {
      reasons.push(`Paid ${input.amountMinor} paise but the order total is ${order.total_minor} paise`)
    }
    if (input.currency !== undefined && input.currency !== 'INR') reasons.push(`Paid in ${input.currency}, not INR`)

    const items = await tx<{ id: string; sku: string; quantity: number; reserved: boolean }[]>`
      SELECT id, sku, quantity, reserved FROM commerce_order_items
      WHERE order_id = ${order.id} ORDER BY sku`
    for (const item of items) {
      if (item.reserved) {
        await tx`
          UPDATE commerce_inventory SET
            quantity_available = quantity_available - ${item.quantity},
            quantity_reserved = quantity_reserved - ${item.quantity},
            updated_at = now()
          WHERE sku = ${item.sku}`
        await tx`UPDATE commerce_order_items SET reserved = FALSE WHERE id = ${item.id}`
        continue
      }
      // The hold was released (late payment) or the SKU is not stock-tracked.
      const [stock] = await tx<{ quantity_available: number; quantity_reserved: number }[]>`
        SELECT quantity_available, quantity_reserved FROM commerce_inventory
        WHERE sku = ${item.sku} FOR UPDATE`
      if (!stock) continue
      if (stock.quantity_available - stock.quantity_reserved >= item.quantity) {
        await tx`
          UPDATE commerce_inventory SET quantity_available = quantity_available - ${item.quantity}, updated_at = now()
          WHERE sku = ${item.sku}`
      } else {
        reasons.push(`Not enough stock left for ${item.sku} × ${item.quantity}`)
      }
    }

    // Offer uses count once paid. A late payment re-claims a use that was released, which
    // can take an offer past its limit; the order still stands but staff are told.
    const overLimit = await tx<{ name: string }[]>`
      SELECT p.name FROM commerce_promotion_redemptions r JOIN commerce_promotions p ON p.id = r.promotion_id
      WHERE r.order_id = ${order.id} AND r.status = 'released' AND p.usage_limit IS NOT NULL
        AND p.usage_limit <= (
          SELECT count(*) FROM commerce_promotion_redemptions used
          WHERE used.promotion_id = p.id AND used.status <> 'released')`
    for (const offer of overLimit) reasons.push(`Offer "${offer.name}" was used beyond its limit`)
    await tx`
      UPDATE commerce_promotion_redemptions SET status = 'redeemed', updated_at = now()
      WHERE order_id = ${order.id} AND status <> 'redeemed'`

    await tx`
      UPDATE commerce_orders SET
        status = 'paid',
        razorpay_payment_id = ${input.razorpayPaymentId},
        paid_at = now(),
        -- The delivery zone's days count from the day of payment, India time.
        expected_delivery_on = CASE WHEN delivery_days IS NULL THEN NULL
          ELSE (now() AT TIME ZONE 'Asia/Kolkata')::date + delivery_days END,
        needs_review = ${reasons.length > 0},
        review_reason = ${reasons.length ? reasons.join('; ') : null},
        updated_at = now()
      WHERE id = ${order.id}`
    if (order.cart_id) {
      await tx`UPDATE commerce_carts SET status = 'converted', updated_at = now() WHERE id = ${order.cart_id}`
    }
    return { found: true as const, orderNumber: order.order_number, alreadyPaid: false }
  })
}

/** Stores verified payment callbacks for auditing. Returns false for a repeated event. */
export async function recordPaymentEvent(event: {
  eventId: string
  source: 'webhook' | 'checkout'
  eventType: string
  razorpayOrderId?: string
  razorpayPaymentId?: string
  payload: unknown
}) {
  const sql = getDatabase()
  const rows = await sql`
    INSERT INTO commerce_payment_events (event_id, source, event_type, razorpay_order_id, razorpay_payment_id, payload)
    VALUES (${event.eventId}, ${event.source}, ${event.eventType}, ${event.razorpayOrderId ?? null},
      ${event.razorpayPaymentId ?? null}, ${sql.json(event.payload as Parameters<typeof sql.json>[0])})
    ON CONFLICT (event_id) DO NOTHING
    RETURNING id`
  return rows.length > 0
}
