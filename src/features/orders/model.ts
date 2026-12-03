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

/** What happens after payment. Only paid orders move through these steps. */
export type FulfilmentStatus = 'unfulfilled' | 'packed' | 'shipped' | 'delivered'

export const FULFILMENT_STEPS: FulfilmentStatus[] = ['unfulfilled', 'packed', 'shipped', 'delivered']

export const FULFILMENT_LABEL: Record<FulfilmentStatus, string> = {
  unfulfilled: 'Preparing your order',
  packed: 'Packed',
  shipped: 'Shipped',
  delivered: 'Delivered',
}

/** Shorter labels for the owner's order screen. */
export const FULFILMENT_ADMIN_LABEL: Record<FulfilmentStatus, string> = {
  unfulfilled: 'To pack',
  packed: 'Packed',
  shipped: 'Shipped',
  delivered: 'Delivered',
}

export function isFulfilmentStatus(value: unknown): value is FulfilmentStatus {
  return typeof value === 'string' && (FULFILMENT_STEPS as string[]).includes(value)
}

export interface ShipmentInput {
  courier: string
  trackingNumber: string
  trackingUrl: string
}

/**
 * Checks a staff fulfilment update. Steps can move forward or back one at a time
 * (to correct a mistake), only on paid orders, and shipping needs a tracking number.
 */
export function validateFulfilmentChange(input: {
  orderStatus: OrderStatus
  from: FulfilmentStatus
  to: unknown
  shipment?: Partial<Record<keyof ShipmentInput, unknown>>
}): { ok: true; to: FulfilmentStatus; shipment: ShipmentInput; recordsShipment: boolean } | { ok: false; message: string } {
  if (input.orderStatus !== 'paid') return { ok: false, message: 'Only paid orders can be packed or shipped.' }
  if (!isFulfilmentStatus(input.to)) return { ok: false, message: 'Choose a valid status.' }
  const distance = FULFILMENT_STEPS.indexOf(input.to) - FULFILMENT_STEPS.indexOf(input.from)
  if (distance === 0) return { ok: false, message: 'The order already has this status.' }
  if (Math.abs(distance) > 1 && !(input.from === 'unfulfilled' && input.to === 'shipped')) {
    return { ok: false, message: 'Move the order one step at a time.' }
  }
  const text = (value: unknown, max: number) => (typeof value === 'string' ? value.trim().slice(0, max) : '')
  const shipment = {
    courier: text(input.shipment?.courier, 80),
    trackingNumber: text(input.shipment?.trackingNumber, 80),
    trackingUrl: text(input.shipment?.trackingUrl, 500),
  }
  // Moving forward to shipped records the shipment; stepping back from delivered keeps it.
  const recordsShipment = input.to === 'shipped' && distance > 0
  if (recordsShipment && !shipment.trackingNumber) return { ok: false, message: 'Add the tracking number before marking the order shipped.' }
  if (shipment.trackingUrl && !/^https:\/\/[^\s]+$/i.test(shipment.trackingUrl)) {
    return { ok: false, message: 'The tracking link must start with https://' }
  }
  return { ok: true, to: input.to, shipment, recordsShipment }
}

/** Parses an on-hand stock count typed by staff. Never below what is held for unpaid orders. */
export function parseStockCount(value: unknown, reserved: number): { ok: true; count: number } | { ok: false; message: string } {
  const raw = typeof value === 'number' ? String(value) : typeof value === 'string' ? value.trim() : ''
  if (!/^\d{1,6}$/.test(raw)) return { ok: false, message: 'Enter a whole number from 0 to 999999.' }
  const count = Number(raw)
  if (count < reserved) return { ok: false, message: `At least ${reserved} ${reserved === 1 ? 'is' : 'are'} held for orders awaiting payment.` }
  return { ok: true, count }
}
