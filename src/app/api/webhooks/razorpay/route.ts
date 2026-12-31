import { after, type NextRequest } from 'next/server'

import { hasDatabaseConfig } from '@/lib/database/postgres'
import { markOrderPaid, recordPaymentEvent } from '@/features/orders/server/orders'
import { verifyWebhookSignature } from '@/features/payments/signature'
import { sendOrderPlacedEmails } from '@/features/notifications/server/order-emails'
import { reportError } from '@/lib/monitoring'

interface RazorpayWebhook {
  event?: string
  payload?: {
    payment?: { entity?: { id?: string; order_id?: string; amount?: number; currency?: string; status?: string } }
  }
}

/**
 * Razorpay webhook (payment.captured, order.paid, payment.failed). Marks orders as
 * paid even when the customer closed the browser before Checkout returned.
 */
export async function POST(request: NextRequest) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET
  if (!secret || !hasDatabaseConfig()) {
    return Response.json({ message: 'Webhook is not configured.' }, { status: 500 })
  }

  // The signature covers the exact raw body, so read it before parsing.
  const rawBody = await request.text()
  if (!verifyWebhookSignature(rawBody, request.headers.get('x-razorpay-signature') ?? '', secret)) {
    return Response.json({ message: 'Invalid signature.' }, { status: 401 })
  }

  let body: RazorpayWebhook
  try {
    body = JSON.parse(rawBody) as RazorpayWebhook
  } catch {
    return Response.json({ message: 'Invalid JSON.' }, { status: 400 })
  }

  const event = body.event ?? 'unknown'
  const payment = body.payload?.payment?.entity
  try {
    if ((event === 'payment.captured' || event === 'order.paid') && payment?.id && payment.order_id && typeof payment.amount === 'number') {
      const result = await markOrderPaid({
        razorpayOrderId: payment.order_id,
        razorpayPaymentId: payment.id,
        amountMinor: payment.amount,
        currency: payment.currency,
      })
      // Payments for Razorpay orders this store did not create are acknowledged and logged only.
      if (!result.found) console.warn(`Razorpay ${event} for unknown order ${payment.order_id}`)
      // Covers customers who closed the browser before checkout returned. Sends at most once.
      else after(() => sendOrderPlacedEmails(result.orderNumber))
    }
    await recordPaymentEvent({
      eventId: request.headers.get('x-razorpay-event-id') ?? `${event}:${payment?.id ?? crypto.randomUUID()}`,
      source: 'webhook',
      eventType: event,
      razorpayOrderId: payment?.order_id,
      razorpayPaymentId: payment?.id,
      payload: body,
    })
    return Response.json({ received: true })
  } catch (error) {
    reportError(error, { area: 'payments', step: 'razorpay-webhook', event })
    // A non-2xx response makes Razorpay retry the delivery.
    return Response.json({ message: 'Could not process the webhook.' }, { status: 500 })
  }
}
