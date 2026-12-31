import 'server-only'

import { getDatabase, hasDatabaseConfig } from '@/lib/database/postgres'
import { getCurrentCustomer } from '@/features/auth/server/session'
import type { Deduction } from '@/features/promotions/model'
import { isOrderNumber, type FulfilmentStatus, type OrderStatus, type PaymentMethod } from '../model'
import { linkGuestOrders } from './guest-orders'
import { readRecentOrderIds, UUID_PATTERN } from './orders'
import { mobileContext } from '@/lib/mobile-context'

/** What the customer sees about delivery. Delivery person details only while it is out. */
export interface OrderDelivery {
  /** YYYY-MM-DD, India time. */
  expectedOn: string | null
  /** Set while the order is delayed. */
  revisedOn: string | null
  deliveryPerson: string | null
  deliveryPersonPhone: string | null
  outForDeliveryAt: Date | null
  deliveredAt: Date | null
}

export interface OrderSummary {
  orderNumber: string
  status: OrderStatus
  fulfilment: FulfilmentStatus
  expectedOn: string | null
  revisedOn: string | null
  totalMinor: number
  createdAt: Date
  itemCount: number
}

export interface OrderDetails {
  orderNumber: string
  status: OrderStatus
  fulfilment: FulfilmentStatus
  /** Courier tracking from before own delivery; empty for newer orders. */
  shipment: { courier: string | null; trackingNumber: string | null; trackingUrl: string | null; shippedAt: Date | null; deliveredAt: Date | null }
  delivery: OrderDelivery
  fullName: string
  email: string
  phone: string
  address: {
    addressLine1: string
    addressLine2?: string
    city: string
    state: string
    postalCode: string
    country: string
  }
  deliveryNote: string | null
  subtotalMinor: number
  shippingMinor: number
  /** The offers applied, as they were when the order was placed. */
  offers: Deduction[]
  totalMinor: number
  paymentMethod: PaymentMethod
  /** For cash on delivery: whether the delivery person has collected the cash. */
  cashCollected: boolean
  createdAt: Date
  paidAt: Date | null
  items: Array<{
    sku: string
    productName: string
    productSlug: string | null
    variantLabel: string
    quantity: number
    unitPriceMinor: number
    lineTotalMinor: number
  }>
}

/**
 * Loads an order only for the browser that placed or looked it up, the signed-in
 * customer who owns it, or someone with its secret key (from its email links, or the
 * app's key after placing or looking it up). Anyone else gets null, even with a valid
 * order number.
 */
export async function getViewableOrder(orderNumber: unknown, accessKey?: unknown): Promise<OrderDetails | null> {
  if (!isOrderNumber(orderNumber) || !hasDatabaseConfig()) return null
  const [recentIds, customer] = await Promise.all([readRecentOrderIds(), getCurrentCustomer()])
  const mobileKey = mobileContext.getStore()?.orderKey ?? null
  const keys = [accessKey, mobileKey].filter((key): key is string => typeof key === 'string' && UUID_PATTERN.test(key))
  if (!recentIds.length && !customer && !keys.length) return null

  const sql = getDatabase()
  const find = () => sql<{
    id: string
    order_number: string
    status: OrderStatus
    fulfilment_status: FulfilmentStatus
    courier: string | null
    tracking_number: string | null
    tracking_url: string | null
    shipped_at: Date | null
    delivered_at: Date | null
    expected_on: string | null
    revised_on: string | null
    delivery_person: string | null
    delivery_person_phone: string | null
    full_name: string
    email: string
    phone: string
    shipping_address: OrderDetails['address']
    delivery_note: string | null
    subtotal_minor: string
    shipping_minor: string
    promotions: Deduction[]
    total_minor: string
    payment_method: PaymentMethod
    cash_collected_at: Date | null
    created_at: Date
    paid_at: Date | null
  }[]>`
    SELECT id, order_number, status, fulfilment_status, courier, tracking_number, tracking_url, shipped_at, delivered_at,
      expected_delivery_on::text AS expected_on, revised_delivery_on::text AS revised_on, delivery_person, delivery_person_phone,
      full_name, email, phone, shipping_address, delivery_note,
      subtotal_minor, shipping_minor, promotions, total_minor, payment_method, cash_collected_at, created_at, paid_at
    FROM commerce_orders
    WHERE order_number = ${orderNumber}
      AND (id = ANY(${recentIds}::uuid[]) OR access_key = ANY(${keys}::uuid[])
        OR (${customer?.id ?? null}::uuid IS NOT NULL AND customer_id = ${customer?.id ?? null}::uuid)
        OR (${mobileKey}::uuid IS NOT NULL AND cart_id IN (SELECT id FROM commerce_carts WHERE cart_key = ${mobileKey}::uuid)))`
  let [order] = await find()
  // A guest order placed with the customer's proven email becomes theirs on first view.
  if (!order && customer) {
    await linkGuestOrders(customer)
    ;[order] = await find()
  }
  if (!order) return null

  const items = await sql<{
    sku: string
    product_name: string
    product_slug: string | null
    variant_label: string
    quantity: number
    unit_price_minor: string
    line_total_minor: string
  }[]>`
    SELECT sku, product_name, product_slug, variant_label, quantity, unit_price_minor, line_total_minor
    FROM commerce_order_items WHERE order_id = ${order.id} ORDER BY id`
  // The delivery person's name and number are shared only while the parcel is with them.
  const out = order.fulfilment_status === 'out_for_delivery'

  return {
    orderNumber: order.order_number,
    status: order.status,
    fulfilment: order.fulfilment_status,
    shipment: {
      courier: order.courier,
      trackingNumber: order.tracking_number,
      trackingUrl: order.tracking_url,
      shippedAt: order.shipped_at,
      deliveredAt: order.delivered_at,
    },
    delivery: {
      expectedOn: order.expected_on,
      revisedOn: order.revised_on,
      deliveryPerson: out ? order.delivery_person : null,
      deliveryPersonPhone: out ? order.delivery_person_phone : null,
      outForDeliveryAt: order.shipped_at,
      deliveredAt: order.delivered_at,
    },
    fullName: order.full_name,
    email: order.email,
    phone: order.phone,
    address: order.shipping_address,
    deliveryNote: order.delivery_note,
    subtotalMinor: Number(order.subtotal_minor),
    shippingMinor: Number(order.shipping_minor),
    offers: order.promotions,
    totalMinor: Number(order.total_minor),
    paymentMethod: order.payment_method,
    cashCollected: Boolean(order.cash_collected_at),
    createdAt: order.created_at,
    paidAt: order.paid_at,
    items: items.map((item) => ({
      sku: item.sku,
      productName: item.product_name,
      productSlug: item.product_slug,
      variantLabel: item.variant_label,
      quantity: item.quantity,
      unitPriceMinor: Number(item.unit_price_minor),
      lineTotalMinor: Number(item.line_total_minor),
    })),
  }
}

/** Paid and in-progress orders for a signed-in customer, newest first, with their guest orders linked. */
export async function listCustomerOrders(customer: { id: string; email: string }): Promise<OrderSummary[]> {
  if (!hasDatabaseConfig()) return []
  await linkGuestOrders(customer)
  const rows = await getDatabase()<{
    order_number: string
    status: OrderStatus
    fulfilment_status: FulfilmentStatus
    expected_on: string | null
    revised_on: string | null
    total_minor: string
    created_at: Date
    item_count: string
  }[]>`
    SELECT o.order_number, o.status, o.fulfilment_status, o.expected_delivery_on::text AS expected_on,
      o.revised_delivery_on::text AS revised_on, o.total_minor, o.created_at,
      COALESCE((SELECT SUM(quantity) FROM commerce_order_items i WHERE i.order_id = o.id), 0) AS item_count
    FROM commerce_orders o
    WHERE o.customer_id = ${customer.id} AND o.status IN ('paid', 'pending_payment')
    ORDER BY o.created_at DESC
    LIMIT 20`
  return rows.map((row) => ({
    orderNumber: row.order_number,
    status: row.status,
    fulfilment: row.fulfilment_status,
    expectedOn: row.expected_on,
    revisedOn: row.revised_on,
    totalMinor: Number(row.total_minor),
    createdAt: row.created_at,
    itemCount: Number(row.item_count),
  }))
}
