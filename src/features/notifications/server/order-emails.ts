import 'server-only'

import { getDatabase, hasDatabaseConfig } from '@/lib/database/postgres'
import { getStorefrontSettings } from '@/features/content/server/queries'
import { reportError } from '@/lib/monitoring'

import { newOrderAlertEmail, orderConfirmationEmail, orderDelayedEmail, orderDeliveredEmail, orderOutForDeliveryEmail, type EmailOrder } from '../templates'
import { hasEmailConfig, sendEmail } from './resend'

/** shipped_email_sent_at records the out-for-delivery email. */
type EmailColumn = 'confirmation_email_sent_at' | 'shipped_email_sent_at' | 'delivered_email_sent_at'

function siteUrl() {
  return (process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000').replace(/\/$/, '')
}

/** Who hears about new orders: ORDER_ALERT_EMAILS, or the admin list. */
function alertRecipients() {
  return (process.env.ORDER_ALERT_EMAILS || process.env.ADMIN_EMAILS || '').split(',').map((email) => email.trim()).filter(Boolean)
}

type OrderRow = {
  id: string; order_number: string; access_key: string; full_name: string; email: string; phone: string
  shipping_address: EmailOrder['address']; delivery_note: string | null
  subtotal_minor: string; shipping_minor: string; total_minor: string; promotions: EmailOrder['offers']
  expected_on: string | null; revised_on: string | null; delivery_person: string | null; delivery_person_phone: string | null
  payment_method: 'online' | 'cod'; cash_collected_at: Date | null; created_at: Date
}

const RETURNING = 'id, order_number, access_key, full_name, email, phone, shipping_address, delivery_note, subtotal_minor, shipping_minor, promotions, total_minor, expected_delivery_on::text AS expected_on, revised_delivery_on::text AS revised_on, delivery_person, delivery_person_phone, payment_method, cash_collected_at, created_at'

async function withItems(order: OrderRow): Promise<EmailOrder & { id: string }> {
  const items = await getDatabase()<{ sku: string; product_name: string; variant_label: string; quantity: number; unit_price_minor: string; line_total_minor: string; gst_rate_percent: string | null; image_url: string | null }[]>`
    SELECT sku, product_name, variant_label, quantity, unit_price_minor, line_total_minor, gst_rate_percent, image_url
    FROM commerce_order_items WHERE order_id = ${order.id} ORDER BY id`
  return {
    id: order.id,
    orderNumber: order.order_number,
    accessKey: order.access_key,
    fullName: order.full_name,
    email: order.email,
    phone: order.phone,
    address: order.shipping_address,
    deliveryNote: order.delivery_note,
    subtotalMinor: Number(order.subtotal_minor),
    shippingMinor: Number(order.shipping_minor),
    offers: order.promotions,
    totalMinor: Number(order.total_minor),
    expectedOn: order.expected_on,
    revisedOn: order.revised_on,
    deliveryPerson: order.delivery_person,
    deliveryPersonPhone: order.delivery_person_phone,
    placedAt: new Date(order.created_at).toISOString(),
    paymentMethod: order.payment_method,
    cashDue: order.payment_method === 'cod' && !order.cash_collected_at,
    items: items.map((item) => ({
      sku: item.sku,
      productName: item.product_name,
      variantLabel: item.variant_label,
      quantity: item.quantity,
      unitPriceMinor: Number(item.unit_price_minor),
      lineTotalMinor: Number(item.line_total_minor),
      gstRatePercent: item.gst_rate_percent === null ? null : Number(item.gst_rate_percent),
      imageUrl: item.image_url,
    })),
  }
}

/**
 * Marks the email as sent before sending, so a second caller (the webhook racing the
 * checkout callback) stops here. Returns the order only to the caller that won.
 */
async function claim(orderNumber: string, column: EmailColumn): Promise<(EmailOrder & { id: string }) | null> {
  const sql = getDatabase()
  const [order] = await sql<OrderRow[]>`
    UPDATE commerce_orders SET ${sql(column)} = now()
    WHERE order_number = ${orderNumber} AND status = 'paid' AND ${sql(column)} IS NULL
    RETURNING ${sql.unsafe(RETURNING)}`
  return order ? withItems(order) : null
}

/** Releases the claim after a failed send, so the next payment confirmation can retry. */
async function release(orderId: string, column: EmailColumn) {
  const sql = getDatabase()
  await sql`UPDATE commerce_orders SET ${sql(column)} = NULL WHERE id = ${orderId}`
}

async function replyTo() {
  try {
    return (await getStorefrontSettings()).supportEmail
  } catch {
    return null
  }
}

/** Customer confirmation plus the owner's new-order alert. Safe to call more than once. */
export async function sendOrderPlacedEmails(orderNumber: string) {
  if (!hasEmailConfig() || !hasDatabaseConfig()) return
  const order = await claim(orderNumber, 'confirmation_email_sent_at')
  if (!order) return
  const url = siteUrl()
  try {
    const confirmation = orderConfirmationEmail(order, url)
    await sendEmail({ to: [order.email], ...confirmation, replyTo: await replyTo(), idempotencyKey: `order-confirmation/${order.id}` })
  } catch (error) {
    await release(order.id, 'confirmation_email_sent_at')
    reportError(error, { area: 'email', email: 'order-confirmation', orderNumber })
    return
  }
  const owners = alertRecipients()
  if (!owners.length) return
  try {
    const alert = newOrderAlertEmail(order, url)
    await sendEmail({ to: owners, ...alert, replyTo: order.email, idempotencyKey: `order-alert/${order.id}` })
  } catch (error) {
    // The customer already has their receipt; the owner still sees the order in /admin.
    reportError(error, { area: 'email', email: 'new-order-alert', orderNumber })
  }
}

/** Sends a one-off customer email, releasing the claim if it fails so it can be retried. */
async function sendClaimed(orderNumber: string, column: EmailColumn, kind: string, build: (order: EmailOrder) => { subject: string; html: string; text: string }) {
  if (!hasEmailConfig() || !hasDatabaseConfig()) return
  const order = await claim(orderNumber, column)
  if (!order) return
  try {
    await sendEmail({ to: [order.email], ...build(order), replyTo: await replyTo(), idempotencyKey: `${kind}/${order.id}` })
  } catch (error) {
    await release(order.id, column)
    reportError(error, { area: 'email', email: kind, orderNumber })
  }
}

/** Tells the customer their order is out for delivery, the first time it goes out. */
export async function sendOutForDeliveryEmail(orderNumber: string) {
  await sendClaimed(orderNumber, 'shipped_email_sent_at', 'order-out-for-delivery', (order) => orderOutForDeliveryEmail(order, siteUrl()))
}

/** Tells the customer their order was delivered, the first time it is marked delivered. */
export async function sendDeliveredEmail(orderNumber: string) {
  await sendClaimed(orderNumber, 'delivered_email_sent_at', 'order-delivered', (order) => orderDeliveredEmail(order, siteUrl()))
}

/** Tells the customer about a delay. Sent once for each new revised date. */
export async function sendDelayedEmail(orderNumber: string) {
  if (!hasEmailConfig() || !hasDatabaseConfig()) return
  const sql = getDatabase()
  const [row] = await sql<OrderRow[]>`
    UPDATE commerce_orders SET delayed_email_sent_for = revised_delivery_on
    WHERE order_number = ${orderNumber} AND status = 'paid' AND fulfilment_status <> 'delivered'
      AND revised_delivery_on IS NOT NULL AND delayed_email_sent_for IS DISTINCT FROM revised_delivery_on
    RETURNING ${sql.unsafe(RETURNING)}`
  if (!row?.revised_on) return
  const order = await withItems(row)
  try {
    const email = orderDelayedEmail({ ...order, revisedOn: row.revised_on }, siteUrl())
    await sendEmail({ to: [order.email], ...email, replyTo: await replyTo(), idempotencyKey: `order-delayed/${order.id}/${row.revised_on}` })
  } catch (error) {
    await sql`UPDATE commerce_orders SET delayed_email_sent_for = NULL WHERE id = ${order.id}`
    reportError(error, { area: 'email', email: 'order-delayed', orderNumber })
  }
}
