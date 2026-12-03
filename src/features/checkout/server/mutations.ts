import 'server-only'

import crypto from 'node:crypto'
import { after } from 'next/server'

import { getDatabase, hasDatabaseConfig } from '@/lib/database/postgres'
import { getCurrentCustomer } from '@/features/auth/server/session'
import { getFreshCartProducts } from '@/features/catalog/server/storefront'
import { resolveVariant } from '@/features/cart/model'
import { readCartKey } from '@/features/cart/server/mutations'
import {
  createOrderNumber,
  MIN_ORDER_MINOR,
  PAYMENT_WINDOW_MINUTES,
  RAZORPAY_MODAL_TIMEOUT_SECONDS,
  SHIPPING_FLAT_MINOR,
} from '@/features/orders/model'
import {
  cancelUnpaidOrder,
  expireStaleOrders,
  markOrderPaid,
  recordPaymentEvent,
  releaseOrder,
  rememberOrder,
} from '@/features/orders/server/orders'
import { verifyCheckoutSignature } from '@/features/payments/signature'
import { checkDelivery } from '@/features/shipping/server/delivery'
import { sendOrderPlacedEmails } from '@/features/notifications/server/order-emails'
import { reportError } from '@/lib/monitoring'
import {
  captureRazorpayPayment,
  createRazorpayOrder,
  fetchRazorpayPayment,
  getRazorpayKeyId,
  getRazorpayKeySecret,
  hasRazorpayConfig,
} from '@/features/payments/server/razorpay'
import { normalizeCustomer, validateCustomer, type CheckoutErrors } from '../model'

export type StartCheckoutResult =
  | { ok: false; message: string; errors?: CheckoutErrors }
  | {
      ok: true
      orderNumber: string
      payment: {
        keyId: string
        razorpayOrderId: string
        amountMinor: number
        currency: 'INR'
        timeoutSeconds: number
        prefill: { name: string; email: string; contact: string }
      }
    }

export type ConfirmPaymentResult =
  | { ok: false; message: string }
  | { ok: true; orderNumber: string }

/** Thrown inside the order transaction to roll it back with a customer-facing message. */
class CheckoutRejected extends Error {}

function parseLines(input: unknown) {
  if (!Array.isArray(input) || !input.length || input.length > 50) return null
  const lines: Array<{ sku: string; quantity: number }> = []
  for (const line of input) {
    const sku = (line as { sku?: unknown })?.sku
    const quantity = (line as { quantity?: unknown })?.quantity
    if (typeof sku !== 'string' || !sku || sku.length > 191) return null
    if (typeof quantity !== 'number' || !Number.isInteger(quantity) || quantity < 1 || quantity > 99) return null
    if (lines.some((existing) => existing.sku === sku)) return null
    lines.push({ sku, quantity })
  }
  return lines.sort((a, b) => a.sku.localeCompare(b.sku))
}

/**
 * Creates an order that holds stock for the payment window, then opens a matching
 * Razorpay order. Prices always come fresh from the published catalog.
 */
export async function startCheckout(rawCustomer: unknown, rawLines: unknown): Promise<StartCheckoutResult> {
  if (!hasDatabaseConfig() || !hasRazorpayConfig()) {
    return { ok: false, message: 'Online payment is not available yet. Please contact us to place your order.' }
  }
  const customer = normalizeCustomer(rawCustomer)
  const errors = validateCustomer(customer)
  if (Object.keys(errors).length) return { ok: false, message: 'Please review the highlighted fields.', errors }

  // Only addresses inside the delivery areas set in the Studio can be paid for.
  const delivery = await checkDelivery(customer.postalCode)
  if (delivery.status !== 'available') {
    const message = customer.country.toLowerCase() === 'india' ? delivery.message : 'We currently deliver within India only.'
    return { ok: false, message, errors: { postalCode: message } }
  }

  const lines = parseLines(rawLines)
  if (!lines) return { ok: false, message: 'The cart is empty or invalid. Review it and try again.' }

  const products = await getFreshCartProducts(lines.map((line) => line.sku))
  const items: Array<{
    sku: string
    quantity: number
    productName: string
    productSlug: string
    variantLabel: string
    unitPriceMinor: number
    lineTotalMinor: number
  }> = []
  for (const line of lines) {
    const match = resolveVariant(products, line.sku)
    if (!match?.variant.active || !Number.isFinite(match.variant.price) || match.variant.price < 0) {
      return { ok: false, message: 'An item in your cart is no longer available. Review your cart and try again.' }
    }
    const unitPriceMinor = Math.round(match.variant.price * 100)
    items.push({
      sku: line.sku,
      quantity: line.quantity,
      productName: match.product.name,
      productSlug: match.product.slug,
      variantLabel: match.variant.label,
      unitPriceMinor,
      lineTotalMinor: unitPriceMinor * line.quantity,
    })
  }
  const subtotalMinor = items.reduce((total, item) => total + item.lineTotalMinor, 0)
  const totalMinor = subtotalMinor + SHIPPING_FLAT_MINOR
  if (totalMinor < MIN_ORDER_MINOR) return { ok: false, message: 'The order total is too low to pay online.' }

  const cartKey = await readCartKey()
  if (!cartKey) return { ok: false, message: 'Could not find your cart. Refresh the page and try again.' }
  const viewer = await getCurrentCustomer()

  const orderId = crypto.randomUUID()
  const orderNumber = createOrderNumber()
  try {
    await getDatabase().begin(async (tx) => {
      await expireStaleOrders(tx)

      const [cart] = await tx<{ id: string; status: string }[]>`
        SELECT id, status FROM commerce_carts WHERE cart_key = ${cartKey} FOR UPDATE`
      if (!cart || cart.status !== 'open') throw new CheckoutRejected('Could not find your cart. Refresh the page and try again.')

      const cartItems = await tx<{ sku: string; quantity: number }[]>`
        SELECT sku, quantity FROM commerce_cart_items WHERE cart_id = ${cart.id} ORDER BY sku`
      const matchesCart = cartItems.length === lines.length
        && [...cartItems].sort((a, b) => a.sku.localeCompare(b.sku))
          .every((item, index) => item.sku === lines[index].sku && Number(item.quantity) === lines[index].quantity)
      if (!matchesCart) throw new CheckoutRejected('Your cart changed. Review it and try again.')

      // An earlier unpaid attempt from this cart stops holding stock.
      const previous = await tx<{ id: string }[]>`
        SELECT id FROM commerce_orders
        WHERE cart_id = ${cart.id} AND status = 'pending_payment'
        FOR UPDATE`
      for (const order of previous) await releaseOrder(tx, order.id, 'cancelled')

      await tx`
        INSERT INTO commerce_orders (
          id, order_number, cart_id, customer_id, full_name, email, phone, shipping_address,
          delivery_note, subtotal_minor, shipping_minor, total_minor, expires_at
        ) VALUES (
          ${orderId}, ${orderNumber}, ${cart.id}, ${viewer?.id ?? null}, ${customer.fullName}, ${customer.email},
          ${customer.phone},
          ${tx.json({
            addressLine1: customer.addressLine1,
            ...(customer.addressLine2 ? { addressLine2: customer.addressLine2 } : {}),
            city: customer.city,
            state: customer.state,
            postalCode: customer.postalCode,
            country: customer.country,
          })},
          ${customer.deliveryNote || null}, ${subtotalMinor}, ${SHIPPING_FLAT_MINOR}, ${totalMinor},
          now() + ${`${PAYMENT_WINDOW_MINUTES} minutes`}::interval
        )`

      // Items are already sorted by SKU, so inventory rows lock in a consistent order.
      for (const item of items) {
        const [stock] = await tx<{ quantity_available: number; quantity_reserved: number; active: boolean }[]>`
          SELECT quantity_available, quantity_reserved, active FROM commerce_inventory
          WHERE sku = ${item.sku} FOR UPDATE`
        if (stock && (!stock.active || stock.quantity_available - stock.quantity_reserved < item.quantity)) {
          throw new CheckoutRejected(`${item.productName} (${item.variantLabel}) does not have enough stock for this quantity.`)
        }
        if (stock) {
          await tx`
            UPDATE commerce_inventory SET quantity_reserved = quantity_reserved + ${item.quantity}, updated_at = now()
            WHERE sku = ${item.sku}`
        }
        await tx`
          INSERT INTO commerce_order_items (
            order_id, sku, product_name, product_slug, variant_label, quantity,
            unit_price_minor, line_total_minor, reserved
          ) VALUES (
            ${orderId}, ${item.sku}, ${item.productName}, ${item.productSlug}, ${item.variantLabel},
            ${item.quantity}, ${item.unitPriceMinor}, ${item.lineTotalMinor}, ${Boolean(stock)}
          )`
      }
    })
  } catch (error) {
    if (error instanceof CheckoutRejected) return { ok: false, message: error.message }
    throw error
  }

  let razorpayOrderId: string
  try {
    const razorpayOrder = await createRazorpayOrder({
      amountMinor: totalMinor,
      receipt: orderNumber,
      notes: { order_id: orderId, order_number: orderNumber },
    })
    razorpayOrderId = razorpayOrder.id
  } catch (error) {
    reportError(error, { area: 'checkout', step: 'create-razorpay-order', orderNumber })
    await cancelUnpaidOrder(orderId)
    return { ok: false, message: 'Could not start the payment. Please try again in a moment.' }
  }
  await getDatabase()`
    UPDATE commerce_orders SET razorpay_order_id = ${razorpayOrderId}, updated_at = now() WHERE id = ${orderId}`
  await rememberOrder(orderId)

  return {
    ok: true,
    orderNumber,
    payment: {
      keyId: getRazorpayKeyId(),
      razorpayOrderId,
      amountMinor: totalMinor,
      currency: 'INR',
      timeoutSeconds: RAZORPAY_MODAL_TIMEOUT_SECONDS,
      prefill: { name: customer.fullName, email: customer.email, contact: customer.phone },
    },
  }
}

/**
 * Called with the values Razorpay Checkout returns. The signature proves they came
 * from Razorpay; the payment is then re-read from the API before the order is paid.
 */
export async function confirmPayment(input: unknown): Promise<ConfirmPaymentResult> {
  const source = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>
  const razorpayOrderId = source.razorpayOrderId
  const razorpayPaymentId = source.razorpayPaymentId
  const signature = source.signature
  if (typeof razorpayOrderId !== 'string' || typeof razorpayPaymentId !== 'string' || typeof signature !== 'string') {
    return { ok: false, message: 'The payment response was incomplete.' }
  }
  if (!hasDatabaseConfig() || !hasRazorpayConfig()) return { ok: false, message: 'Online payment is not available.' }
  if (!verifyCheckoutSignature(razorpayOrderId, razorpayPaymentId, signature, getRazorpayKeySecret())) {
    return { ok: false, message: 'We could not verify this payment. If money was debited, contact us with your order number.' }
  }

  const [order] = await getDatabase()<{ order_number: string; total_minor: string }[]>`
    SELECT order_number, total_minor FROM commerce_orders WHERE razorpay_order_id = ${razorpayOrderId}`
  if (!order) return { ok: false, message: 'We could not find the order for this payment. Please contact us.' }

  let payment = await fetchRazorpayPayment(razorpayPaymentId)
  if (payment.order_id !== razorpayOrderId) {
    return { ok: false, message: 'We could not verify this payment. Please contact us with your order number.' }
  }
  if (payment.status === 'authorized') {
    payment = await captureRazorpayPayment(payment.id, payment.amount)
  }
  await recordPaymentEvent({
    eventId: `checkout:${payment.id}:${payment.status}`,
    source: 'checkout',
    eventType: `payment.${payment.status}`,
    razorpayOrderId,
    razorpayPaymentId: payment.id,
    payload: payment,
  })
  // Anything other than captured is settled later by the webhook; the confirmation page shows it as pending.
  if (payment.status === 'captured') {
    const paid = await markOrderPaid({ razorpayOrderId, razorpayPaymentId: payment.id, amountMinor: payment.amount })
    // Emails go out after the response, so the customer is never kept waiting on them.
    if (paid.found) after(() => sendOrderPlacedEmails(paid.orderNumber))
  }
  return { ok: true, orderNumber: order.order_number }
}
