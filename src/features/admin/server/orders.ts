import 'server-only'

import { getDatabase } from '@/lib/database/postgres'
import type { Deduction } from '@/features/promotions/model'
import {
  isOrderNumber,
  validateFulfilmentChange,
  type FulfilmentStatus,
  type OrderStatus,
  type ShipmentInput,
} from '@/features/orders/model'

export const ORDER_VIEWS = ['to-pack', 'packed', 'shipped', 'delivered', 'review', 'unpaid', 'all'] as const
export type OrderView = (typeof ORDER_VIEWS)[number]

export function orderView(value: unknown): OrderView {
  return typeof value === 'string' && (ORDER_VIEWS as readonly string[]).includes(value) ? (value as OrderView) : 'to-pack'
}

const PAGE_SIZE = 40

export interface AdminOrderRow {
  orderNumber: string
  status: OrderStatus
  fulfilment: FulfilmentStatus
  needsReview: boolean
  fullName: string
  email: string
  city: string
  totalMinor: number
  itemCount: number
  createdAt: Date
}

/**
 * How many orders sit in each queue (for the tab badges), plus paid revenue and order
 * count for today and the last 7 days (India time). One statement, so one round trip.
 */
export async function getOrderSummary() {
  const [row] = await getDatabase()<(Record<OrderView, string> & { today_minor: string; today_orders: string; week_minor: string; week_orders: string })[]>`
    SELECT
      count(*) FILTER (WHERE status = 'paid' AND fulfilment_status = 'unfulfilled') AS "to-pack",
      count(*) FILTER (WHERE status = 'paid' AND fulfilment_status = 'packed') AS "packed",
      count(*) FILTER (WHERE status = 'paid' AND fulfilment_status = 'shipped') AS "shipped",
      count(*) FILTER (WHERE status = 'paid' AND fulfilment_status = 'delivered') AS "delivered",
      count(*) FILTER (WHERE needs_review) AS "review",
      count(*) FILTER (WHERE status = 'pending_payment') AS "unpaid",
      count(*) AS "all",
      COALESCE(sum(total_minor) FILTER (WHERE status = 'paid' AND paid_at >= date_trunc('day', now() AT TIME ZONE 'Asia/Kolkata') AT TIME ZONE 'Asia/Kolkata'), 0) AS today_minor,
      count(*) FILTER (WHERE status = 'paid' AND paid_at >= date_trunc('day', now() AT TIME ZONE 'Asia/Kolkata') AT TIME ZONE 'Asia/Kolkata') AS today_orders,
      COALESCE(sum(total_minor) FILTER (WHERE status = 'paid' AND paid_at >= now() - interval '7 days'), 0) AS week_minor,
      count(*) FILTER (WHERE status = 'paid' AND paid_at >= now() - interval '7 days') AS week_orders
    FROM commerce_orders`
  const counts = Object.fromEntries(ORDER_VIEWS.map((view) => [view, Number(row[view])])) as Record<OrderView, number>
  return {
    counts,
    sales: {
      todayMinor: Number(row.today_minor),
      todayOrders: Number(row.today_orders),
      weekMinor: Number(row.week_minor),
      weekOrders: Number(row.week_orders),
    },
  }
}

export async function listAdminOrders({ view, query, page }: { view: OrderView; query: string; page: number }) {
  const sql = getDatabase()
  const search = query.trim().slice(0, 80)
  const like = `%${search.replace(/[\\%_]/g, (match) => `\\${match}`)}%`
  const offset = (Math.max(1, page) - 1) * PAGE_SIZE
  const viewFilter = {
    'to-pack': sql`o.status = 'paid' AND o.fulfilment_status = 'unfulfilled'`,
    packed: sql`o.status = 'paid' AND o.fulfilment_status = 'packed'`,
    shipped: sql`o.status = 'paid' AND o.fulfilment_status = 'shipped'`,
    delivered: sql`o.status = 'paid' AND o.fulfilment_status = 'delivered'`,
    review: sql`o.needs_review`,
    unpaid: sql`o.status = 'pending_payment'`,
    all: sql`TRUE`,
  }[view]
  // Packing queues read oldest first, so the longest-waiting order is at the top.
  const order = view === 'to-pack' || view === 'packed' ? sql`o.created_at ASC` : sql`o.created_at DESC`
  const rows = await sql<{
    order_number: string
    status: OrderStatus
    fulfilment_status: FulfilmentStatus
    needs_review: boolean
    full_name: string
    email: string
    city: string | null
    total_minor: string
    created_at: Date
    item_count: string
  }[]>`
    SELECT o.order_number, o.status, o.fulfilment_status, o.needs_review, o.full_name, o.email,
      o.shipping_address->>'city' AS city, o.total_minor, o.created_at,
      COALESCE((SELECT sum(quantity) FROM commerce_order_items i WHERE i.order_id = o.id), 0) AS item_count
    FROM commerce_orders o
    WHERE ${viewFilter}
      ${search ? sql`AND (o.order_number ILIKE ${like} OR o.email ILIKE ${like} OR o.full_name ILIKE ${like} OR o.phone ILIKE ${like})` : sql``}
    ORDER BY ${order}
    LIMIT ${PAGE_SIZE + 1} OFFSET ${offset}`
  return {
    hasMore: rows.length > PAGE_SIZE,
    orders: rows.slice(0, PAGE_SIZE).map<AdminOrderRow>((row) => ({
      orderNumber: row.order_number,
      status: row.status,
      fulfilment: row.fulfilment_status,
      needsReview: row.needs_review,
      fullName: row.full_name,
      email: row.email,
      city: row.city ?? '',
      totalMinor: Number(row.total_minor),
      itemCount: Number(row.item_count),
      createdAt: row.created_at,
    })),
  }
}

export interface AdminOrderDetails {
  id: string
  orderNumber: string
  status: OrderStatus
  fulfilment: FulfilmentStatus
  needsReview: boolean
  reviewReason: string | null
  fullName: string
  email: string
  phone: string
  address: { addressLine1: string; addressLine2?: string; city: string; state: string; postalCode: string; country: string }
  deliveryNote: string | null
  staffNote: string | null
  courier: string | null
  trackingNumber: string | null
  trackingUrl: string | null
  subtotalMinor: number
  shippingMinor: number
  /** The offers applied, as they were when the order was placed. */
  offers: Deduction[]
  totalMinor: number
  razorpayOrderId: string | null
  razorpayPaymentId: string | null
  signedIn: boolean
  createdAt: Date
  paidAt: Date | null
  packedAt: Date | null
  shippedAt: Date | null
  deliveredAt: Date | null
  items: Array<{ sku: string; productName: string; productSlug: string | null; variantLabel: string; quantity: number; unitPriceMinor: number; lineTotalMinor: number }>
  events: Array<{ kind: string; detail: Record<string, unknown>; actorEmail: string | null; createdAt: Date }>
}

export async function getAdminOrder(orderNumber: unknown): Promise<AdminOrderDetails | null> {
  if (!isOrderNumber(orderNumber)) return null
  const sql = getDatabase()
  const [order] = await sql<{
    id: string; order_number: string; status: OrderStatus; fulfilment_status: FulfilmentStatus
    needs_review: boolean; review_reason: string | null; full_name: string; email: string; phone: string
    shipping_address: AdminOrderDetails['address']; delivery_note: string | null; staff_note: string | null
    courier: string | null; tracking_number: string | null; tracking_url: string | null
    subtotal_minor: string; shipping_minor: string; total_minor: string; promotions: Deduction[]
    razorpay_order_id: string | null; razorpay_payment_id: string | null; customer_id: string | null
    created_at: Date; paid_at: Date | null; packed_at: Date | null; shipped_at: Date | null; delivered_at: Date | null
  }[]>`SELECT * FROM commerce_orders WHERE order_number = ${orderNumber}`
  if (!order) return null
  const [items, events] = await Promise.all([
    sql<{ sku: string; product_name: string; product_slug: string | null; variant_label: string; quantity: number; unit_price_minor: string; line_total_minor: string }[]>`
      SELECT sku, product_name, product_slug, variant_label, quantity, unit_price_minor, line_total_minor
      FROM commerce_order_items WHERE order_id = ${order.id} ORDER BY id`,
    sql<{ kind: string; detail: Record<string, unknown>; actor_email: string | null; created_at: Date }[]>`
      SELECT kind, detail, actor_email, created_at FROM commerce_order_events
      WHERE order_id = ${order.id} ORDER BY created_at DESC LIMIT 50`,
  ])
  return {
    id: order.id,
    orderNumber: order.order_number,
    status: order.status,
    fulfilment: order.fulfilment_status,
    needsReview: order.needs_review,
    reviewReason: order.review_reason,
    fullName: order.full_name,
    email: order.email,
    phone: order.phone,
    address: order.shipping_address,
    deliveryNote: order.delivery_note,
    staffNote: order.staff_note,
    courier: order.courier,
    trackingNumber: order.tracking_number,
    trackingUrl: order.tracking_url,
    subtotalMinor: Number(order.subtotal_minor),
    shippingMinor: Number(order.shipping_minor),
    offers: order.promotions,
    totalMinor: Number(order.total_minor),
    razorpayOrderId: order.razorpay_order_id,
    razorpayPaymentId: order.razorpay_payment_id,
    signedIn: Boolean(order.customer_id),
    createdAt: order.created_at,
    paidAt: order.paid_at,
    packedAt: order.packed_at,
    shippedAt: order.shipped_at,
    deliveredAt: order.delivered_at,
    items: items.map((item) => ({
      sku: item.sku,
      productName: item.product_name,
      productSlug: item.product_slug,
      variantLabel: item.variant_label,
      quantity: item.quantity,
      unitPriceMinor: Number(item.unit_price_minor),
      lineTotalMinor: Number(item.line_total_minor),
    })),
    events: events.map((event) => ({ kind: event.kind, detail: event.detail, actorEmail: event.actor_email, createdAt: event.created_at })),
  }
}

export type AdminActionResult = { ok: true; message: string } | { ok: false; message: string }

/** Moves a paid order to its next (or previous) fulfilment step and logs who did it. */
export async function changeFulfilment(input: {
  orderNumber: unknown
  to: unknown
  shipment: Partial<Record<keyof ShipmentInput, unknown>>
  actorEmail: string
}): Promise<AdminActionResult & { changed?: { to: FulfilmentStatus; orderId: string } }> {
  if (!isOrderNumber(input.orderNumber)) return { ok: false, message: 'Order not found.' }
  return getDatabase().begin(async (tx) => {
    const [order] = await tx<{ id: string; status: OrderStatus; fulfilment_status: FulfilmentStatus }[]>`
      SELECT id, status, fulfilment_status FROM commerce_orders WHERE order_number = ${input.orderNumber as string} FOR UPDATE`
    if (!order) return { ok: false as const, message: 'Order not found.' }
    const change = validateFulfilmentChange({ orderStatus: order.status, from: order.fulfilment_status, to: input.to, shipment: input.shipment })
    if (!change.ok) return change
    const shipped = change.recordsShipment
    await tx`
      UPDATE commerce_orders SET
        fulfilment_status = ${change.to},
        packed_at = CASE WHEN ${change.to}::text = 'packed' THEN COALESCE(packed_at, now()) WHEN ${change.to}::text = 'unfulfilled' THEN NULL ELSE packed_at END,
        shipped_at = CASE WHEN ${change.to}::text IN ('shipped', 'delivered') THEN COALESCE(shipped_at, now()) ELSE NULL END,
        delivered_at = CASE WHEN ${change.to}::text = 'delivered' THEN COALESCE(delivered_at, now()) ELSE NULL END,
        courier = CASE WHEN ${shipped}::boolean THEN ${change.shipment.courier || null}::text ELSE courier END,
        tracking_number = CASE WHEN ${shipped}::boolean THEN ${change.shipment.trackingNumber || null}::text ELSE tracking_number END,
        tracking_url = CASE WHEN ${shipped}::boolean THEN ${change.shipment.trackingUrl || null}::text ELSE tracking_url END,
        updated_at = now()
      WHERE id = ${order.id}`
    await tx`
      INSERT INTO commerce_order_events (order_id, kind, detail, actor_email)
      VALUES (${order.id}, 'fulfilment', ${tx.json({ from: order.fulfilment_status, to: change.to, ...(shipped ? change.shipment : {}) })}, ${input.actorEmail})`
    return { ok: true as const, message: 'Order updated.', changed: { to: change.to, orderId: order.id } }
  })
}

export async function saveStaffNote(input: { orderNumber: unknown; note: unknown; actorEmail: string }): Promise<AdminActionResult> {
  if (!isOrderNumber(input.orderNumber)) return { ok: false, message: 'Order not found.' }
  const note = typeof input.note === 'string' ? input.note.trim().slice(0, 2000) : ''
  return getDatabase().begin(async (tx) => {
    const [order] = await tx<{ id: string }[]>`
      UPDATE commerce_orders SET staff_note = ${note || null}, updated_at = now()
      WHERE order_number = ${input.orderNumber as string} RETURNING id`
    if (!order) return { ok: false as const, message: 'Order not found.' }
    await tx`INSERT INTO commerce_order_events (order_id, kind, detail, actor_email) VALUES (${order.id}, 'note', ${tx.json({ note })}, ${input.actorEmail})`
    return { ok: true as const, message: 'Note saved.' }
  })
}

/** Clears the "needs review" flag once staff have dealt with the payment problem. */
export async function resolveReview(input: { orderNumber: unknown; actorEmail: string }): Promise<AdminActionResult> {
  if (!isOrderNumber(input.orderNumber)) return { ok: false, message: 'Order not found.' }
  return getDatabase().begin(async (tx) => {
    const [order] = await tx<{ id: string; review_reason: string | null }[]>`
      UPDATE commerce_orders SET needs_review = FALSE, updated_at = now()
      WHERE order_number = ${input.orderNumber as string} AND needs_review RETURNING id, review_reason`
    if (!order) return { ok: false as const, message: 'This order is not waiting for review.' }
    await tx`INSERT INTO commerce_order_events (order_id, kind, detail, actor_email) VALUES (${order.id}, 'review-resolved', ${tx.json({ reason: order.review_reason })}, ${input.actorEmail})`
    return { ok: true as const, message: 'Marked as reviewed.' }
  })
}
