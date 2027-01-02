import 'server-only'

import crypto from 'node:crypto'
import { after } from 'next/server'

import { getDatabase, hasDatabaseConfig } from '@/lib/database/postgres'
import { getCurrentCustomer } from '@/features/auth/server/session'
import { getFreshCartProducts } from '@/features/catalog/server/storefront'
import { resolveVariant } from '@/features/cart/model'
import { readCartKey } from '@/features/cart/server/mutations'
import {
  CHECKOUT_LIMITS,
  codUnavailableReason,
  createOrderNumber,
  isPaymentMethod,
  MIN_ORDER_MINOR,
  PAYMENT_WINDOW_MINUTES,
  RAZORPAY_MODAL_TIMEOUT_SECONDS,
  SHIPPING_FLAT_MINOR,
} from '@/features/orders/model'
import {
  cancelUnpaidOrder,
  confirmCodOrder,
  expireStaleOrders,
  markOrderPaid,
  recordPaymentEvent,
  releaseOrder,
  rememberOrder,
} from '@/features/orders/server/orders'
import { verifyCheckoutSignature } from '@/features/payments/signature'
import { normalizeCode, promotionLine, type PromotionLine } from '@/features/promotions/model'
import { priceOrderOffers } from '@/features/promotions/server/promotions'
import { checkCartDelivery } from '@/features/shipping/server/delivery'
import { sendOrderPlacedEmails } from '@/features/notifications/server/order-emails'
import { reportError } from '@/lib/monitoring'
import { CONSENT_REQUIRED, CONSENT_VERSION, hasConsent } from '@/lib/consent'
import { clientHash } from '@/lib/security/client-hash'
import {
  captureRazorpayPayment,
  createRazorpayOrder,
  fetchRazorpayPayment,
  getRazorpayKeyId,
  getRazorpayKeySecret,
  hasRazorpayConfig,
} from '@/features/payments/server/razorpay'
import { normalizeCustomer, parseLines, validateCustomer, type CheckoutErrors } from '../model'

export type StartCheckoutResult =
  | { ok: false; message: string; errors?: CheckoutErrors }
  /** Cash on delivery: the order is already confirmed and there is nothing to pay now. */
  | { ok: true; orderNumber: string; paymentMethod: 'cod' }
  | {
      ok: true
      orderNumber: string
      paymentMethod: 'online'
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

/**
 * Creates an order that holds stock (and any limited offer it uses) for the payment
 * window, then opens a matching Razorpay order. Prices always come fresh from the
 * published catalog, and offers are re-priced here: if the total differs from the one
 * the shopper saw, nothing is charged and they are asked to review it. A cash on
 * delivery order is confirmed in the same transaction instead, with no Razorpay order.
 */
export async function startCheckout(
  rawCustomer: unknown,
  rawLines: unknown,
  offers: { couponCode?: unknown; expectedTotalMinor?: unknown; paymentMethod?: unknown; consent?: unknown } = {},
): Promise<StartCheckoutResult> {
  // Older app versions send no method, and pay online.
  const paymentMethod = isPaymentMethod(offers.paymentMethod) ? offers.paymentMethod : 'online'
  if (!hasDatabaseConfig() || (paymentMethod === 'online' && !hasRazorpayConfig())) {
    return { ok: false, message: 'Online payment is not available yet. Please contact us to place your order.' }
  }
  if (!hasConsent(offers.consent)) return { ok: false, message: CONSENT_REQUIRED }
  const customer = normalizeCustomer(rawCustomer)
  const errors = validateCustomer(customer)
  if (Object.keys(errors).length) return { ok: false, message: 'Please review the highlighted fields.', errors }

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
    gstRatePercent: number | null
    imageUrl: string | null
  }> = []
  const offerLines: PromotionLine[] = []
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
      gstRatePercent: match.product.gstRatePercent ?? null,
      imageUrl: (match.variant.image ?? match.product.image)?.src ?? null,
    })
    offerLines.push(promotionLine(match.product, match.variant, line.quantity))
  }
  // Only addresses inside the delivery areas set in the Studio can be paid for, and
  // only for products that are delivered there.
  const delivery = await checkCartDelivery(customer.postalCode, items.map((item) => ({ slug: item.productSlug, name: item.productName })))
  if (!delivery.ok) {
    const message = customer.country.toLowerCase() === 'india' ? delivery.message : 'We currently deliver within India only.'
    return { ok: false, message, errors: delivery.productName ? undefined : { postalCode: message } }
  }

  const subtotalMinor = items.reduce((total, item) => total + item.lineTotalMinor, 0)
  const couponCode = normalizeCode(offers.couponCode)

  const cartKey = await readCartKey()
  if (!cartKey) return { ok: false, message: 'Could not find your cart. Refresh the page and try again.' }
  const viewer = await getCurrentCustomer()
  const visitor = await clientHash()
  const phoneDigits = customer.phone.replace(/\D/g, '').slice(-10)

  const orderId = crypto.randomUUID()
  const orderNumber = createOrderNumber()
  let totalMinor: number
  try {
    totalMinor = await getDatabase().begin(async (tx) => {
      // One checkout at a time per visitor, and per phone number for COD, so the limits
      // below cannot be beaten by sending many checkouts at once. Always visitor first,
      // then phone, so two checkouts never wait on each other.
      await tx`SELECT pg_advisory_xact_lock(hashtextextended(${`checkout:${visitor}`}, 0))`
      if (paymentMethod === 'cod') await tx`SELECT pg_advisory_xact_lock(hashtextextended(${`cod:${phoneDigits}`}, 0))`
      await expireStaleOrders(tx)

      // Abuse limits: too many checkouts from one visitor, unpaid checkouts holding stock,
      // or COD orders nobody pays for.
      const [usage] = await tx<{ attempts: number; open_unpaid: number; cod_today: number; open_cod: number }[]>`
        SELECT
          count(*) FILTER (WHERE client_hash = ${visitor} AND created_at > now() - interval '1 hour')::int AS attempts,
          -- This cart's own unpaid attempt is released below, so it does not count.
          count(*) FILTER (WHERE client_hash = ${visitor} AND status = 'pending_payment' AND expires_at > now()
            AND cart_id IS DISTINCT FROM (SELECT id FROM commerce_carts WHERE cart_key = ${cartKey}))::int AS open_unpaid,
          count(*) FILTER (WHERE client_hash = ${visitor} AND payment_method = 'cod' AND status = 'paid'
            AND created_at > now() - interval '24 hours')::int AS cod_today,
          count(*) FILTER (WHERE payment_method = 'cod' AND status = 'paid' AND fulfilment_status <> 'delivered'
            AND (right(regexp_replace(phone, '[^0-9]', '', 'g'), 10) = ${phoneDigits}
              OR lower(email) = ${customer.email.toLowerCase()}))::int AS open_cod
        FROM commerce_orders
        WHERE client_hash = ${visitor} OR (payment_method = 'cod' AND status = 'paid' AND fulfilment_status <> 'delivered')`
      if (usage.attempts >= CHECKOUT_LIMITS.attemptsPerHour) {
        throw new CheckoutRejected('Too many checkout attempts. Please wait a while and try again, or contact us to place your order.')
      }
      if (usage.open_unpaid >= CHECKOUT_LIMITS.openUnpaidPerVisitor) {
        throw new CheckoutRejected('You have unpaid checkouts open. Finish paying for one, or wait 30 minutes and try again.')
      }
      if (paymentMethod === 'cod' && (usage.cod_today >= CHECKOUT_LIMITS.codPerDay || usage.open_cod >= CHECKOUT_LIMITS.openCodPerCustomer)) {
        throw new CheckoutRejected('You already have cash on delivery orders on the way. Please pay online for this order, or contact us.')
      }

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

      // Priced after the earlier attempt is released, so a retry never counts its own use.
      const priced = await priceOrderOffers(tx, { lines: offerLines, couponCode, email: customer.email, customerId: viewer?.id ?? null })
      if (couponCode && priced.couponError) throw new CheckoutRejected(`Code ${couponCode}: ${priced.couponError} Remove it to continue.`)
      const discountMinor = priced.itemDiscountMinor + priced.shippingDiscountMinor
      const orderTotalMinor = subtotalMinor + SHIPPING_FLAT_MINOR - discountMinor
      if (orderTotalMinor !== offers.expectedTotalMinor) {
        throw new CheckoutRejected('The offers on your cart changed since the total was shown. Review the new total and pay again.')
      }
      if (paymentMethod === 'cod') {
        const codProblem = codUnavailableReason(orderTotalMinor)
        if (codProblem) throw new CheckoutRejected(codProblem)
      } else if (orderTotalMinor < MIN_ORDER_MINOR) throw new CheckoutRejected('The order total is too low to pay online.')

      await tx`
        INSERT INTO commerce_orders (
          id, order_number, cart_id, customer_id, full_name, email, phone, shipping_address,
          delivery_note, subtotal_minor, shipping_minor, discount_minor, coupon_code, promotions, total_minor, expires_at,
          delivery_days, payment_method, client_hash, consent_version, consent_at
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
          ${customer.deliveryNote || null}, ${subtotalMinor}, ${SHIPPING_FLAT_MINOR}, ${discountMinor},
          ${priced.deductions.some((deduction) => deduction.code === couponCode) ? couponCode : null},
          ${tx.json(priced.deductions)}, ${orderTotalMinor},
          now() + ${`${PAYMENT_WINDOW_MINUTES} minutes`}::interval,
          ${delivery.days}, ${paymentMethod}, ${visitor}, ${CONSENT_VERSION}, now()
        )`
      // Each use is held while the shopper pays, and released with the order if they do not.
      for (const deduction of priced.deductions) {
        await tx`
          INSERT INTO commerce_promotion_redemptions (promotion_id, order_id, email, customer_id, discount_minor)
          VALUES (${deduction.promotionId}, ${orderId}, ${customer.email.toLowerCase()}, ${viewer?.id ?? null}, ${deduction.amountMinor})`
      }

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
            unit_price_minor, line_total_minor, gst_rate_percent, image_url, reserved
          ) VALUES (
            ${orderId}, ${item.sku}, ${item.productName}, ${item.productSlug}, ${item.variantLabel},
            ${item.quantity}, ${item.unitPriceMinor}, ${item.lineTotalMinor}, ${item.gstRatePercent}, ${item.imageUrl}, ${Boolean(stock)}
          )`
      }
      if (paymentMethod === 'cod') await confirmCodOrder(tx, orderId)
      return orderTotalMinor
    })
  } catch (error) {
    if (error instanceof CheckoutRejected) return { ok: false, message: error.message }
    throw error
  }

  if (paymentMethod === 'cod') {
    await rememberOrder(orderId)
    // Emails go out after the response, so the customer is never kept waiting on them.
    after(() => sendOrderPlacedEmails(orderNumber))
    return { ok: true, orderNumber, paymentMethod }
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
    paymentMethod,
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
    const paid = await markOrderPaid({ razorpayOrderId, razorpayPaymentId: payment.id, amountMinor: payment.amount, currency: payment.currency })
    // Emails go out after the response, so the customer is never kept waiting on them.
    if (paid.found) after(() => sendOrderPlacedEmails(paid.orderNumber))
  }
  return { ok: true, orderNumber: order.order_number }
}
