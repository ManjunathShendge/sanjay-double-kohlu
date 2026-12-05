import 'server-only'

import { getDatabase, hasDatabaseConfig } from '@/lib/database/postgres'
import { getStorefrontSettings } from '@/features/content/server/queries'
import { reportError } from '@/lib/monitoring'

import { newOrderAlertEmail, orderConfirmationEmail, orderShippedEmail, type EmailOrder } from '../templates'
import { hasEmailConfig, sendEmail } from './resend'

type EmailColumn = 'confirmation_email_sent_at' | 'shipped_email_sent_at'

function siteUrl() {
  return (process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000').replace(/\/$/, '')
}

/** Who hears about new orders: ORDER_ALERT_EMAILS, or the admin list. */
function alertRecipients() {
  return (process.env.ORDER_ALERT_EMAILS || process.env.ADMIN_EMAILS || '').split(',').map((email) => email.trim()).filter(Boolean)
}

/**
 * Marks the email as sent before sending, so a second caller (the webhook racing the
 * checkout callback) stops here. Returns the order only to the caller that won.
 */
async function claim(orderNumber: string, column: EmailColumn): Promise<(EmailOrder & { id: string }) | null> {
  const sql = getDatabase()
  const [order] = await sql<{
    id: string; order_number: string; full_name: string; email: string; phone: string
    shipping_address: EmailOrder['address']; delivery_note: string | null
    subtotal_minor: string; shipping_minor: string; total_minor: string; promotions: EmailOrder['offers']
    courier: string | null; tracking_number: string | null; tracking_url: string | null
  }[]>`
    UPDATE commerce_orders SET ${sql(column)} = now()
    WHERE order_number = ${orderNumber} AND status = 'paid' AND ${sql(column)} IS NULL
    RETURNING id, order_number, full_name, email, phone, shipping_address, delivery_note,
      subtotal_minor, shipping_minor, promotions, total_minor, courier, tracking_number, tracking_url`
  if (!order) return null
  const items = await sql<{ product_name: string; variant_label: string; quantity: number; line_total_minor: string }[]>`
    SELECT product_name, variant_label, quantity, line_total_minor FROM commerce_order_items WHERE order_id = ${order.id} ORDER BY id`
  return {
    id: order.id,
    orderNumber: order.order_number,
    fullName: order.full_name,
    email: order.email,
    phone: order.phone,
    address: order.shipping_address,
    deliveryNote: order.delivery_note,
    subtotalMinor: Number(order.subtotal_minor),
    shippingMinor: Number(order.shipping_minor),
    offers: order.promotions,
    totalMinor: Number(order.total_minor),
    courier: order.courier,
    trackingNumber: order.tracking_number,
    trackingUrl: order.tracking_url,
    items: items.map((item) => ({ productName: item.product_name, variantLabel: item.variant_label, quantity: item.quantity, lineTotalMinor: Number(item.line_total_minor) })),
  }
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

/** Tells the customer their parcel is on the way, the first time the order is marked shipped. */
export async function sendOrderShippedEmail(orderNumber: string) {
  if (!hasEmailConfig() || !hasDatabaseConfig()) return
  const order = await claim(orderNumber, 'shipped_email_sent_at')
  if (!order) return
  try {
    const shipped = orderShippedEmail(order, siteUrl())
    await sendEmail({ to: [order.email], ...shipped, replyTo: await replyTo(), idempotencyKey: `order-shipped/${order.id}` })
  } catch (error) {
    await release(order.id, 'shipped_email_sent_at')
    reportError(error, { area: 'email', email: 'order-shipped', orderNumber })
  }
}
