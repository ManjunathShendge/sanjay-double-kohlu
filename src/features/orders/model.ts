export type OrderStatus = 'pending_payment' | 'paid' | 'cancelled' | 'expired'

/** Stock is held this long while the customer pays; the Razorpay modal times out first. */
export const PAYMENT_WINDOW_MINUTES = 30
export const RAZORPAY_MODAL_TIMEOUT_SECONDS = 25 * 60

/**
 * Delivery charge added to every order, in paise. Zero until the store confirms its
 * delivery pricing; change it here and the checkout summary and Razorpay amount follow.
 */
export const SHIPPING_FLAT_MINOR = 0

/** Razorpay rejects orders below ₹1. */
export const MIN_ORDER_MINOR = 100

const ORDER_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

/** Human-friendly reference such as SDK-7Q4M9XKP, without easily confused characters. */
export function createOrderNumber() {
  const bytes = globalThis.crypto.getRandomValues(new Uint8Array(8))
  let suffix = ''
  for (const byte of bytes) suffix += ORDER_ALPHABET[byte % ORDER_ALPHABET.length]
  return `SDK-${suffix}`
}

export function isOrderNumber(value: unknown): value is string {
  return typeof value === 'string' && /^SDK-[A-HJ-NP-Z2-9]{8}$/.test(value)
}

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  pending_payment: 'Awaiting payment',
  paid: 'Paid',
  cancelled: 'Cancelled',
  expired: 'Payment window expired',
}
