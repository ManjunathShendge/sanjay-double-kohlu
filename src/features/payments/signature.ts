import crypto from 'node:crypto'

function hmacMatches(payload: string, signature: string, secret: string) {
  if (!secret || !signature) return false
  const expected = Buffer.from(crypto.createHmac('sha256', secret).update(payload).digest('hex'))
  const received = Buffer.from(signature)
  return expected.length === received.length && crypto.timingSafeEqual(expected, received)
}

/** Verifies the signature Razorpay Checkout returns after a successful payment. */
export function verifyCheckoutSignature(
  razorpayOrderId: string,
  razorpayPaymentId: string,
  signature: string,
  keySecret: string,
) {
  return hmacMatches(`${razorpayOrderId}|${razorpayPaymentId}`, signature, keySecret)
}

/** Verifies the X-Razorpay-Signature header against the exact raw request body. */
export function verifyWebhookSignature(rawBody: string, signature: string, webhookSecret: string) {
  return hmacMatches(rawBody, signature, webhookSecret)
}
