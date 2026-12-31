import 'server-only'

import { recordActivity } from '@/features/activity/server/record'
import { isEmailConfirmationRequired } from '@/lib/auth/providers'
import { getDatabase, hasDatabaseConfig } from '@/lib/database/postgres'
import { reportError } from '@/lib/monitoring'
import { clientHash } from '@/lib/security/client-hash'
import { CONSENT_REQUIRED, hasConsent } from '@/lib/consent'

import { normalizeOrderNumber, ORDER_LOOKUP_LIMITS, parseOrderContact } from '../model'

/**
 * Links guest orders to this account when they were placed with an email the customer
 * has proven they own: their Google account's email, or a confirmed email while Supabase
 * requires confirmation. Checked against auth tables, never the session's claims. Orders
 * placed while signed in to another account stay with that account.
 */
export async function linkGuestOrders(customer: { id: string; email: string }): Promise<void> {
  if (!hasDatabaseConfig()) return
  try {
    const confirmedEmails = await isEmailConfirmationRequired()
    const linked = await getDatabase()<{ order_number: string }[]>`
      WITH proven AS (
        SELECT lower(email) AS email FROM auth.users
        WHERE id = ${customer.id} AND ${confirmedEmails} AND email_confirmed_at IS NOT NULL AND email IS NOT NULL
        UNION
        SELECT lower(identity_data->>'email') FROM auth.identities
        WHERE user_id = ${customer.id} AND provider = 'google' AND identity_data->>'email_verified' = 'true'
          AND identity_data->>'email' IS NOT NULL
      )
      UPDATE commerce_orders SET customer_id = ${customer.id}
      WHERE customer_id IS NULL AND lower(email) IN (SELECT email FROM proven)
      RETURNING order_number`
    if (linked.length) {
      await recordActivity({
        category: 'account', action: 'account.guest_orders_linked', actorType: 'customer', actorId: customer.id, actorEmail: customer.email,
        summary: `Linked ${linked.length} guest ${linked.length === 1 ? 'order' : 'orders'} to the account`,
        detail: { orders: linked.map((order) => order.order_number) },
      })
    }
  } catch (error) {
    // The orders still show by their other routes; linking is retried on the next visit.
    reportError(error, { area: 'checkout', step: 'link-guest-orders' })
  }
}

export type OrderLookupField = 'orderNumber' | 'contact' | 'consent'

export type OrderLookupResult =
  | { ok: true; orderId: string; orderNumber: string; accessKey: string }
  | { ok: false; message: string; errors?: Partial<Record<OrderLookupField, string>> }

const NOT_FOUND = 'We could not find an order with those details. Check the order number in your confirmation email, and use the email or phone number given at checkout.'

/**
 * Finds an order from its number and the email or phone given at checkout. Any mismatch
 * gives the same answer, so it does not reveal which orders exist. Failures are limited
 * per visitor and per order, so neither can be guessed.
 */
export async function lookupGuestOrder(input: { orderNumber: unknown; contact: unknown; consent: unknown }): Promise<OrderLookupResult> {
  const orderNumber = normalizeOrderNumber(input.orderNumber)
  const contact = parseOrderContact(input.contact)
  const errors: Partial<Record<OrderLookupField, string>> = {}
  if (!orderNumber) errors.orderNumber = 'Enter the order number from your confirmation email, such as SDK-7Q4M9XKP.'
  if (!contact) errors.contact = 'Enter the email address or the 10-digit phone number used at checkout.'
  if (!hasConsent(input.consent)) errors.consent = CONSENT_REQUIRED
  if (!orderNumber || !contact || errors.consent) return { ok: false, message: 'Please check the highlighted fields.', errors }
  if (!hasDatabaseConfig()) return { ok: false, message: 'Order lookup is unavailable right now. Please try again later.' }

  const sql = getDatabase()
  const visitor = await clientHash()
  const [recent] = await sql<{ by_visitor: number; by_order: number }[]>`
    SELECT count(*) FILTER (WHERE client_hash = ${visitor})::int AS by_visitor,
      count(*) FILTER (WHERE order_number = ${orderNumber})::int AS by_order
    FROM commerce_order_lookups
    WHERE created_at > now() - interval '1 hour' AND (client_hash = ${visitor} OR order_number = ${orderNumber})`
  if (recent.by_visitor >= ORDER_LOOKUP_LIMITS.perVisitor || recent.by_order >= ORDER_LOOKUP_LIMITS.perOrder) {
    return { ok: false, message: 'Too many attempts. Please try again in an hour, or contact us with your order number.' }
  }

  const [order] = await sql<{ id: string; order_number: string; access_key: string }[]>`
    SELECT id, order_number, access_key FROM commerce_orders
    WHERE order_number = ${orderNumber}
      AND (lower(email) = ${contact.email}
        OR right(regexp_replace(phone, '[^0-9]', '', 'g'), 10) = ${contact.phone})`
  if (order) return { ok: true, orderId: order.id, orderNumber: order.order_number, accessKey: order.access_key }

  await sql`INSERT INTO commerce_order_lookups (client_hash, order_number) VALUES (${visitor}, ${orderNumber})`
  await sql`DELETE FROM commerce_order_lookups WHERE created_at < now() - interval '1 day'`
  return { ok: false, message: NOT_FOUND }
}
