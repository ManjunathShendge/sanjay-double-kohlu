import 'server-only'

import { getDatabase } from '@/lib/database/postgres'
import { resolveVariant } from '@/features/cart/model'
import { getFreshCartProducts } from '@/features/catalog/server/storefront'
import type { Deduction } from '@/features/promotions/model'
import {
  FULFILMENT_STEPS,
  indiaToday,
  isOrderNumber,
  validateDeliveryDate,
  validateFulfilmentChange,
  type DispatchInput,
  type FulfilmentStatus,
  type OrderStatus,
  type PaymentMethod,
} from '@/features/orders/model'

export const ORDER_VIEWS = ['new', 'packing', 'packed', 'out-for-delivery', 'delayed', 'delivered', 'review', 'unpaid', 'all'] as const
export type OrderView = (typeof ORDER_VIEWS)[number]

export function orderView(value: unknown): OrderView {
  return typeof value === 'string' && (ORDER_VIEWS as readonly string[]).includes(value) ? (value as OrderView) : 'new'
}

/** Work queues whose orders can be printed together as delivery slips. */
export const PRINTABLE_VIEWS: readonly OrderView[] = ['new', 'packing', 'packed', 'out-for-delivery', 'delayed']

const PAGE_SIZE = 40

type Sql = ReturnType<typeof getDatabase>

/** The WHERE clause for each queue. Orders are aliased as "o". */
function viewFilter(sql: Sql, view: OrderView) {
  switch (view) {
    case 'new': return sql`o.status = 'paid' AND o.fulfilment_status = 'ordered'`
    case 'packing': return sql`o.status = 'paid' AND o.fulfilment_status = 'packing'`
    case 'packed': return sql`o.status = 'paid' AND o.fulfilment_status = 'packed'`
    case 'out-for-delivery': return sql`o.status = 'paid' AND o.fulfilment_status = 'out_for_delivery'`
    // Marked delayed, or past the expected date with no delay recorded (India time).
    case 'delayed': return sql`o.status = 'paid' AND o.fulfilment_status <> 'delivered'
      AND (o.revised_delivery_on IS NOT NULL OR o.expected_delivery_on < ${indiaToday()}::date)`
    case 'delivered': return sql`o.status = 'paid' AND o.fulfilment_status = 'delivered'`
    case 'review': return sql`o.needs_review`
    case 'unpaid': return sql`o.status = 'pending_payment'`
    case 'all': return sql`TRUE`
  }
}

export interface AdminOrderRow {
  orderNumber: string
  status: OrderStatus
  paymentMethod: PaymentMethod
  cashCollected: boolean
  fulfilment: FulfilmentStatus
  expectedOn: string | null
  revisedOn: string | null
  deliveryPerson: string | null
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
  const sql = getDatabase()
  const [row] = await sql<(Record<OrderView, string> & { today_minor: string; today_orders: string; week_minor: string; week_orders: string })[]>`
    SELECT
      count(*) FILTER (WHERE ${viewFilter(sql, 'new')}) AS "new",
      count(*) FILTER (WHERE ${viewFilter(sql, 'packing')}) AS "packing",
      count(*) FILTER (WHERE ${viewFilter(sql, 'packed')}) AS "packed",
      count(*) FILTER (WHERE ${viewFilter(sql, 'out-for-delivery')}) AS "out-for-delivery",
      count(*) FILTER (WHERE ${viewFilter(sql, 'delayed')}) AS "delayed",
      count(*) FILTER (WHERE ${viewFilter(sql, 'delivered')}) AS "delivered",
      count(*) FILTER (WHERE ${viewFilter(sql, 'review')}) AS "review",
      count(*) FILTER (WHERE ${viewFilter(sql, 'unpaid')}) AS "unpaid",
      count(*) AS "all",
      COALESCE(sum(total_minor) FILTER (WHERE status = 'paid' AND paid_at >= date_trunc('day', now() AT TIME ZONE 'Asia/Kolkata') AT TIME ZONE 'Asia/Kolkata'), 0) AS today_minor,
      count(*) FILTER (WHERE status = 'paid' AND paid_at >= date_trunc('day', now() AT TIME ZONE 'Asia/Kolkata') AT TIME ZONE 'Asia/Kolkata') AS today_orders,
      COALESCE(sum(total_minor) FILTER (WHERE status = 'paid' AND paid_at >= now() - interval '7 days'), 0) AS week_minor,
      count(*) FILTER (WHERE status = 'paid' AND paid_at >= now() - interval '7 days') AS week_orders
    FROM commerce_orders o`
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
  // Work queues read oldest first, so the longest-waiting order is at the top. Delayed
  // orders sort by the date they are now due.
  const order = view === 'delayed'
    ? sql`COALESCE(o.revised_delivery_on, o.expected_delivery_on) ASC, o.created_at ASC`
    : view === 'new' || view === 'packing' || view === 'packed' || view === 'out-for-delivery' ? sql`o.created_at ASC` : sql`o.created_at DESC`
  const rows = await sql<{
    order_number: string
    status: OrderStatus
    payment_method: PaymentMethod
    cash_collected_at: Date | null
    fulfilment_status: FulfilmentStatus
    expected_on: string | null
    revised_on: string | null
    delivery_person: string | null
    needs_review: boolean
    full_name: string
    email: string
    city: string | null
    total_minor: string
    created_at: Date
    item_count: string
  }[]>`
    SELECT o.order_number, o.status, o.payment_method, o.cash_collected_at, o.fulfilment_status, o.expected_delivery_on::text AS expected_on,
      o.revised_delivery_on::text AS revised_on, o.delivery_person, o.needs_review, o.full_name, o.email,
      o.shipping_address->>'city' AS city, o.total_minor, o.created_at,
      COALESCE((SELECT sum(quantity) FROM commerce_order_items i WHERE i.order_id = o.id), 0) AS item_count
    FROM commerce_orders o
    WHERE ${viewFilter(sql, view)}
      ${search ? sql`AND (o.order_number ILIKE ${like} OR o.email ILIKE ${like} OR o.full_name ILIKE ${like} OR o.phone ILIKE ${like})` : sql``}
    ORDER BY ${order}
    LIMIT ${PAGE_SIZE + 1} OFFSET ${offset}`
  return {
    hasMore: rows.length > PAGE_SIZE,
    orders: rows.slice(0, PAGE_SIZE).map<AdminOrderRow>((row) => ({
      orderNumber: row.order_number,
      status: row.status,
      paymentMethod: row.payment_method,
      cashCollected: Boolean(row.cash_collected_at),
      fulfilment: row.fulfilment_status,
      expectedOn: row.expected_on,
      revisedOn: row.revised_on,
      deliveryPerson: row.delivery_person,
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
  /** Tracking from the old courier flow, kept for orders shipped before own delivery. */
  courier: string | null
  trackingNumber: string | null
  trackingUrl: string | null
  expectedOn: string | null
  revisedOn: string | null
  delayReason: string | null
  deliveryPerson: string | null
  deliveryPersonPhone: string | null
  receivedBy: string | null
  slipPrintedAt: Date | null
  subtotalMinor: number
  shippingMinor: number
  /** The offers applied, as they were when the order was placed. */
  offers: Deduction[]
  totalMinor: number
  paymentMethod: PaymentMethod
  cashCollectedAt: Date | null
  razorpayOrderId: string | null
  razorpayPaymentId: string | null
  signedIn: boolean
  createdAt: Date
  paidAt: Date | null
  packingAt: Date | null
  packedAt: Date | null
  outForDeliveryAt: Date | null
  deliveredAt: Date | null
  items: Array<{
    sku: string; productName: string; productSlug: string | null; variantLabel: string; quantity: number; unitPriceMinor: number; lineTotalMinor: number
    /** Recorded at checkout; empty for orders placed before GST rates and photos were kept. */
    gstRatePercent: number | null; imageUrl: string | null
  }>
  events: Array<{ kind: string; detail: Record<string, unknown>; actorEmail: string | null; createdAt: Date }>
}

type ReceiptItem = { sku: string; gstRatePercent: number | null; imageUrl: string | null }

/**
 * Orders placed before GST rates and photos were saved take them from today's catalog,
 * so every receipt shows its tax. If the catalog cannot be read the items stay as they are.
 */
async function withCatalogDetails<T extends ReceiptItem>(items: T[]): Promise<T[]> {
  const missing = [...new Set(items.filter((item) => item.gstRatePercent === null || !item.imageUrl).map((item) => item.sku))]
  if (!missing.length) return items
  try {
    const products = (await Promise.all(Array.from({ length: Math.ceil(missing.length / 100) },
      (_, i) => getFreshCartProducts(missing.slice(i * 100, i * 100 + 100))))).flat()
    return items.map((item) => {
      const match = resolveVariant(products, item.sku)
      if (!match) return item
      return {
        ...item,
        gstRatePercent: item.gstRatePercent ?? match.product.gstRatePercent ?? null,
        imageUrl: item.imageUrl ?? (match.variant.image ?? match.product.image)?.src ?? null,
      }
    })
  } catch {
    return items
  }
}

export async function getAdminOrder(orderNumber: unknown): Promise<AdminOrderDetails | null> {
  if (!isOrderNumber(orderNumber)) return null
  const sql = getDatabase()
  const [order] = await sql<{
    id: string; order_number: string; status: OrderStatus; fulfilment_status: FulfilmentStatus
    needs_review: boolean; review_reason: string | null; full_name: string; email: string; phone: string
    shipping_address: AdminOrderDetails['address']; delivery_note: string | null; staff_note: string | null
    courier: string | null; tracking_number: string | null; tracking_url: string | null
    expected_on: string | null; revised_on: string | null; delay_reason: string | null
    delivery_person: string | null; delivery_person_phone: string | null; received_by: string | null; slip_printed_at: Date | null
    subtotal_minor: string; shipping_minor: string; total_minor: string; promotions: Deduction[]
    razorpay_order_id: string | null; razorpay_payment_id: string | null; customer_id: string | null
    payment_method: PaymentMethod; cash_collected_at: Date | null
    created_at: Date; paid_at: Date | null; packing_at: Date | null; packed_at: Date | null; shipped_at: Date | null; delivered_at: Date | null
  }[]>`
    SELECT *, expected_delivery_on::text AS expected_on, revised_delivery_on::text AS revised_on
    FROM commerce_orders WHERE order_number = ${orderNumber}`
  if (!order) return null
  const [items, events] = await Promise.all([
    sql<{ sku: string; product_name: string; product_slug: string | null; variant_label: string; quantity: number; unit_price_minor: string; line_total_minor: string; gst_rate_percent: string | null; image_url: string | null }[]>`
      SELECT sku, product_name, product_slug, variant_label, quantity, unit_price_minor, line_total_minor, gst_rate_percent, image_url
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
    expectedOn: order.expected_on,
    revisedOn: order.revised_on,
    delayReason: order.delay_reason,
    deliveryPerson: order.delivery_person,
    deliveryPersonPhone: order.delivery_person_phone,
    receivedBy: order.received_by,
    slipPrintedAt: order.slip_printed_at,
    subtotalMinor: Number(order.subtotal_minor),
    shippingMinor: Number(order.shipping_minor),
    offers: order.promotions,
    totalMinor: Number(order.total_minor),
    paymentMethod: order.payment_method,
    cashCollectedAt: order.cash_collected_at,
    razorpayOrderId: order.razorpay_order_id,
    razorpayPaymentId: order.razorpay_payment_id,
    signedIn: Boolean(order.customer_id),
    createdAt: order.created_at,
    paidAt: order.paid_at,
    packingAt: order.packing_at,
    packedAt: order.packed_at,
    outForDeliveryAt: order.shipped_at,
    deliveredAt: order.delivered_at,
    items: await withCatalogDetails(items.map((item) => ({
      sku: item.sku,
      productName: item.product_name,
      productSlug: item.product_slug,
      variantLabel: item.variant_label,
      quantity: item.quantity,
      unitPriceMinor: Number(item.unit_price_minor),
      lineTotalMinor: Number(item.line_total_minor),
      gstRatePercent: item.gst_rate_percent === null ? null : Number(item.gst_rate_percent),
      imageUrl: item.image_url,
    }))),
    events: events.map((event) => ({ kind: event.kind, detail: event.detail, actorEmail: event.actor_email, createdAt: event.created_at })),
  }
}

export type AdminActionResult = { ok: true; message: string } | { ok: false; message: string }

/** Moves a paid order along (or one step back) and logs who did it. */
export async function changeFulfilment(input: {
  orderNumber: unknown
  to: unknown
  dispatch: Partial<Record<keyof DispatchInput, unknown>>
  actorEmail: string
}): Promise<AdminActionResult & { changed?: { to: FulfilmentStatus; forward: boolean } }> {
  if (!isOrderNumber(input.orderNumber)) return { ok: false, message: 'Order not found.' }
  return getDatabase().begin(async (tx) => {
    const [order] = await tx<{ id: string; status: OrderStatus; fulfilment_status: FulfilmentStatus }[]>`
      SELECT id, status, fulfilment_status FROM commerce_orders WHERE order_number = ${input.orderNumber as string} FOR UPDATE`
    if (!order) return { ok: false as const, message: 'Order not found.' }
    const change = validateFulfilmentChange({ orderStatus: order.status, from: order.fulfilment_status, to: input.to, dispatch: input.dispatch })
    if (!change.ok) return change
    const step = FULFILMENT_STEPS.indexOf(change.to)
    const dispatching = change.to === 'out_for_delivery' && change.forward
    const { deliveryPerson, deliveryPersonPhone, receivedBy } = change.dispatch
    // Each step keeps its first time, and loses it when the order steps back past it.
    await tx`
      UPDATE commerce_orders SET
        fulfilment_status = ${change.to},
        packing_at = CASE WHEN ${step}::int >= 1 THEN COALESCE(packing_at, now()) END,
        packed_at = CASE WHEN ${step}::int >= 2 THEN COALESCE(packed_at, now()) END,
        shipped_at = CASE WHEN ${step}::int >= 3 THEN COALESCE(shipped_at, now()) END,
        delivered_at = CASE WHEN ${step}::int >= 4 THEN COALESCE(delivered_at, now()) END,
        delivery_person = CASE WHEN ${dispatching}::boolean THEN ${deliveryPerson}::text WHEN ${step}::int < 3 THEN NULL ELSE delivery_person END,
        delivery_person_phone = CASE WHEN ${dispatching}::boolean THEN ${deliveryPersonPhone || null}::text WHEN ${step}::int < 3 THEN NULL ELSE delivery_person_phone END,
        received_by = CASE WHEN ${step}::int >= 4 THEN ${receivedBy || null}::text END,
        -- The delivery person collects a COD order's cash at the handover.
        cash_collected_at = CASE WHEN payment_method = 'cod' AND ${step}::int >= 4 THEN COALESCE(cash_collected_at, now()) END,
        updated_at = now()
      WHERE id = ${order.id}`
    const detail = {
      from: order.fulfilment_status,
      to: change.to,
      ...(dispatching ? { deliveryPerson, ...(deliveryPersonPhone ? { deliveryPersonPhone } : {}) } : {}),
      ...(change.to === 'delivered' && receivedBy ? { receivedBy } : {}),
    }
    await tx`
      INSERT INTO commerce_order_events (order_id, kind, detail, actor_email)
      VALUES (${order.id}, 'fulfilment', ${tx.json(detail)}, ${input.actorEmail})`
    return { ok: true as const, message: 'Order updated.', changed: { to: change.to, forward: change.forward } }
  })
}

/**
 * Cancels a cash on delivery order that will not be delivered, for example because the
 * customer refused it. Its stock goes back on sale and its offer uses are released.
 */
export async function cancelCodOrder(input: { orderNumber: unknown; reason: unknown; actorEmail: string }): Promise<AdminActionResult> {
  if (!isOrderNumber(input.orderNumber)) return { ok: false, message: 'Order not found.' }
  const reason = typeof input.reason === 'string' ? input.reason.trim().slice(0, 300) : ''
  return getDatabase().begin(async (tx) => {
    const [order] = await tx<{ id: string }[]>`
      SELECT id FROM commerce_orders
      WHERE order_number = ${input.orderNumber as string} AND status = 'paid' AND payment_method = 'cod' AND fulfilment_status <> 'delivered'
      FOR UPDATE`
    if (!order) return { ok: false as const, message: 'Only cash on delivery orders that are not yet delivered can be cancelled.' }
    const items = await tx<{ sku: string; quantity: number }[]>`
      SELECT sku, sum(quantity)::int AS quantity FROM commerce_order_items WHERE order_id = ${order.id} GROUP BY sku ORDER BY sku`
    // Only stock-tracked SKUs have an inventory row to return the packs to.
    for (const item of items) {
      await tx`
        UPDATE commerce_inventory SET quantity_available = quantity_available + ${item.quantity}, updated_at = now()
        WHERE sku = ${item.sku}`
    }
    await tx`
      UPDATE commerce_promotion_redemptions SET status = 'released', updated_at = now()
      WHERE order_id = ${order.id} AND status <> 'released'`
    await tx`UPDATE commerce_orders SET status = 'cancelled', updated_at = now() WHERE id = ${order.id}`
    await tx`INSERT INTO commerce_order_events (order_id, kind, detail, actor_email)
      VALUES (${order.id}, 'cod-cancelled', ${tx.json(reason ? { reason } : {})}, ${input.actorEmail})`
    return { ok: true as const, message: 'Order cancelled and its stock returned.' }
  })
}

/** Sets the date the customer is told to expect delivery, for example when the zone has no delivery days. */
export async function setExpectedDate(input: { orderNumber: unknown; date: unknown; actorEmail: string }): Promise<AdminActionResult> {
  if (!isOrderNumber(input.orderNumber)) return { ok: false, message: 'Order not found.' }
  const date = validateDeliveryDate(input.date)
  if (!date.ok) return date
  return getDatabase().begin(async (tx) => {
    const [order] = await tx<{ id: string; previous: string | null }[]>`
      SELECT id, expected_delivery_on::text AS previous FROM commerce_orders
      WHERE order_number = ${input.orderNumber as string} AND status = 'paid' AND fulfilment_status <> 'delivered'
      FOR UPDATE`
    if (!order) return { ok: false as const, message: 'Only paid orders that are not yet delivered can get a delivery date.' }
    await tx`UPDATE commerce_orders SET expected_delivery_on = ${date.date}::date, updated_at = now() WHERE id = ${order.id}`
    await tx`INSERT INTO commerce_order_events (order_id, kind, detail, actor_email)
      VALUES (${order.id}, 'expected-date', ${tx.json({ from: order.previous, to: date.date })}, ${input.actorEmail})`
    return { ok: true as const, message: 'Delivery date saved.' }
  })
}

/** Marks an undelivered order delayed, with a revised delivery date the customer sees. */
export async function markDelayed(input: { orderNumber: unknown; date: unknown; reason: unknown; actorEmail: string }): Promise<AdminActionResult & { date?: string }> {
  if (!isOrderNumber(input.orderNumber)) return { ok: false, message: 'Order not found.' }
  const date = validateDeliveryDate(input.date)
  if (!date.ok) return date
  const reason = typeof input.reason === 'string' ? input.reason.trim().slice(0, 300) : ''
  return getDatabase().begin(async (tx) => {
    const [order] = await tx<{ id: string }[]>`
      UPDATE commerce_orders SET revised_delivery_on = ${date.date}::date, delay_reason = ${reason || null}, updated_at = now()
      WHERE order_number = ${input.orderNumber as string} AND status = 'paid' AND fulfilment_status <> 'delivered'
      RETURNING id`
    if (!order) return { ok: false as const, message: 'Only paid orders that are not yet delivered can be marked delayed.' }
    await tx`INSERT INTO commerce_order_events (order_id, kind, detail, actor_email)
      VALUES (${order.id}, 'delayed', ${tx.json({ date: date.date, ...(reason ? { reason } : {}) })}, ${input.actorEmail})`
    return { ok: true as const, message: 'Marked delayed. The customer now sees the new date.', date: date.date }
  })
}

/** Removes the delay, so the customer sees the original expected date again. */
export async function clearDelay(input: { orderNumber: unknown; actorEmail: string }): Promise<AdminActionResult> {
  if (!isOrderNumber(input.orderNumber)) return { ok: false, message: 'Order not found.' }
  return getDatabase().begin(async (tx) => {
    const [order] = await tx<{ id: string }[]>`
      UPDATE commerce_orders SET revised_delivery_on = NULL, delay_reason = NULL, updated_at = now()
      WHERE order_number = ${input.orderNumber as string} AND revised_delivery_on IS NOT NULL
      RETURNING id`
    if (!order) return { ok: false as const, message: 'This order is not marked delayed.' }
    await tx`INSERT INTO commerce_order_events (order_id, kind, detail, actor_email) VALUES (${order.id}, 'delay-cleared', ${tx.json({})}, ${input.actorEmail})`
    return { ok: true as const, message: 'Delay removed.' }
  })
}

/** Delivery people used in the last 90 days, offered as suggestions when dispatching. */
export async function listDeliveryPeople(): Promise<Array<{ name: string; phone: string | null }>> {
  return getDatabase()<{ name: string; phone: string | null }[]>`
    SELECT DISTINCT ON (lower(delivery_person)) delivery_person AS name, delivery_person_phone AS phone
    FROM commerce_orders
    WHERE delivery_person IS NOT NULL AND shipped_at > now() - interval '90 days'
    ORDER BY lower(delivery_person), shipped_at DESC
    LIMIT 30`
}

export interface PrintableOrder {
  orderNumber: string
  fulfilment: FulfilmentStatus
  fullName: string
  phone: string
  address: AdminOrderDetails['address']
  deliveryNote: string | null
  staffNote: string | null
  totalMinor: number
  /** Cash the delivery person collects at the door: the total for an uncollected COD order, else 0. */
  cashDueMinor: number
  paidAt: Date | null
  expectedOn: string | null
  revisedOn: string | null
  deliveryPerson: string | null
  deliveryPersonPhone: string | null
  createdAt: Date
  paymentMethod: PaymentMethod
  subtotalMinor: number
  shippingMinor: number
  offers: Deduction[]
  items: Array<{
    sku: string; productName: string; variantLabel: string; quantity: number; unitPriceMinor: number; lineTotalMinor: number
    gstRatePercent: number | null; imageUrl: string | null
  }>
}

/**
 * Paid orders to print as delivery slips: one order by number, or every order in a
 * work queue (up to 100, oldest first).
 */
export async function getPrintableOrders(input: { orderNumber?: string; view?: OrderView }): Promise<PrintableOrder[]> {
  const sql = getDatabase()
  let filter
  if (input.orderNumber !== undefined) {
    if (!isOrderNumber(input.orderNumber)) return []
    filter = sql`o.order_number = ${input.orderNumber} AND o.status = 'paid'`
  } else if (input.view && PRINTABLE_VIEWS.includes(input.view)) {
    filter = viewFilter(sql, input.view)
  } else return []
  const orders = await sql<{
    id: string; order_number: string; fulfilment_status: FulfilmentStatus; full_name: string; phone: string
    shipping_address: AdminOrderDetails['address']; delivery_note: string | null; staff_note: string | null; total_minor: string; paid_at: Date | null
    payment_method: PaymentMethod; cash_collected_at: Date | null
    expected_on: string | null; revised_on: string | null; delivery_person: string | null; delivery_person_phone: string | null
    created_at: Date; subtotal_minor: string; shipping_minor: string; promotions: Deduction[]
  }[]>`
    SELECT o.id, o.order_number, o.fulfilment_status, o.full_name, o.phone, o.shipping_address, o.delivery_note, o.staff_note, o.total_minor,
      o.created_at, o.subtotal_minor, o.shipping_minor, o.promotions, o.payment_method, o.cash_collected_at, o.paid_at, o.expected_delivery_on::text AS expected_on, o.revised_delivery_on::text AS revised_on,
      o.delivery_person, o.delivery_person_phone
    FROM commerce_orders o WHERE ${filter}
    ORDER BY o.created_at ASC LIMIT 100`
  if (!orders.length) return []
  const rows = await sql<{
    order_id: string; sku: string; product_name: string; variant_label: string; quantity: number
    unit_price_minor: string; line_total_minor: string; gst_rate_percent: string | null; image_url: string | null
  }[]>`
    SELECT order_id, sku, product_name, variant_label, quantity, unit_price_minor, line_total_minor, gst_rate_percent, image_url
    FROM commerce_order_items
    WHERE order_id = ANY(${orders.map((order) => order.id)}::uuid[]) ORDER BY id`
  const items = await withCatalogDetails(rows.map((item) => ({
    orderId: item.order_id, sku: item.sku, productName: item.product_name, variantLabel: item.variant_label, quantity: item.quantity,
    unitPriceMinor: Number(item.unit_price_minor), lineTotalMinor: Number(item.line_total_minor),
    gstRatePercent: item.gst_rate_percent === null ? null : Number(item.gst_rate_percent), imageUrl: item.image_url,
  })))
  return orders.map((order) => ({
    orderNumber: order.order_number,
    fulfilment: order.fulfilment_status,
    fullName: order.full_name,
    phone: order.phone,
    address: order.shipping_address,
    deliveryNote: order.delivery_note,
    staffNote: order.staff_note,
    totalMinor: Number(order.total_minor),
    cashDueMinor: order.payment_method === 'cod' && !order.cash_collected_at ? Number(order.total_minor) : 0,
    paidAt: order.paid_at,
    expectedOn: order.expected_on,
    revisedOn: order.revised_on,
    deliveryPerson: order.delivery_person,
    deliveryPersonPhone: order.delivery_person_phone,
    createdAt: order.created_at,
    paymentMethod: order.payment_method,
    subtotalMinor: Number(order.subtotal_minor),
    shippingMinor: Number(order.shipping_minor),
    offers: order.promotions,
    items: items.filter((item) => item.orderId === order.id),
  }))
}

/** Records that slips were printed, so staff can see which orders already have one. */
export async function markSlipsPrinted(input: { orderNumbers: unknown; actorEmail: string }): Promise<AdminActionResult> {
  const numbers = Array.isArray(input.orderNumbers) ? input.orderNumbers.filter(isOrderNumber).slice(0, 100) : []
  if (!numbers.length) return { ok: false, message: 'No orders to print.' }
  return getDatabase().begin(async (tx) => {
    const orders = await tx<{ id: string }[]>`
      UPDATE commerce_orders SET slip_printed_at = now() WHERE order_number = ANY(${numbers}::text[]) AND status = 'paid' RETURNING id`
    for (const order of orders) {
      await tx`INSERT INTO commerce_order_events (order_id, kind, detail, actor_email) VALUES (${order.id}, 'slip-printed', ${tx.json({})}, ${input.actorEmail})`
    }
    return { ok: true as const, message: `${orders.length} ${orders.length === 1 ? 'slip' : 'slips'} printed.` }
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
