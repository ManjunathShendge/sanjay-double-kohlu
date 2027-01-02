export type OrderStatus = 'pending_payment' | 'paid' | 'cancelled' | 'expired'

/** Stock is held this long while the customer pays; the Razorpay modal times out first. */
export const PAYMENT_WINDOW_MINUTES = 30
export const RAZORPAY_MODAL_TIMEOUT_SECONDS = 25 * 60

/**
 * Delivery charge added to every order, in paise. Zero until the store confirms its
 * delivery pricing; change it here and the checkout summary and Razorpay amount follow.
 */
export const SHIPPING_FLAT_MINOR = 0

/** The store's state. Deliveries inside it are charged CGST + SGST, others IGST. */
export const STORE_STATE = 'Delhi'

/**
 * The GST included in tax-inclusive prices, one row per rate. Item offers lower the
 * amount taxed, shared across lines in proportion to their value. Lines without a rate
 * are left out.
 */
export function includedGst(lines: Array<{ amountMinor: number; ratePercent: number | null | undefined }>, itemDiscountMinor = 0) {
  const subtotal = lines.reduce((total, line) => total + line.amountMinor, 0)
  const charged = subtotal > 0 ? Math.max(0, subtotal - itemDiscountMinor) / subtotal : 0
  const byRate = new Map<number, number>()
  for (const line of lines) {
    if (line.ratePercent == null || !Number.isFinite(line.ratePercent)) continue
    byRate.set(line.ratePercent, (byRate.get(line.ratePercent) ?? 0) + line.amountMinor)
  }
  return [...byRate].sort(([a], [b]) => a - b).map(([ratePercent, amountMinor]) => ({
    ratePercent,
    taxMinor: Math.round(amountMinor * charged * ratePercent / (100 + ratePercent)),
  }))
}

/** "CGST + SGST 5.0%" within the store's state, "IGST 5.0%" for the rest of India. */
export function gstLabel(ratePercent: number, state?: string | null) {
  const interState = state && !state.trim().toLowerCase().includes(STORE_STATE.toLowerCase())
  return `${interState ? 'IGST' : 'CGST + SGST'} ${ratePercent.toFixed(1)}%`
}

/** Razorpay rejects orders below ₹1. */
export const MIN_ORDER_MINOR = 100

/**
 * How the customer pays: online through Razorpay, or in cash to the delivery person.
 * A COD order is confirmed straight away (status "paid") and its cash is recorded as
 * collected when it is marked delivered.
 */
export type PaymentMethod = 'online' | 'cod'

export function isPaymentMethod(value: unknown): value is PaymentMethod {
  return value === 'online' || value === 'cod'
}

/** Largest order total accepted as cash on delivery, in paise. Larger orders pay online. */
export const COD_MAX_ORDER_MINOR = 5_000_00

/**
 * Abuse limits at checkout, per visitor (salted IP hash) and per customer. A COD order
 * holds stock with nothing paid, so it is limited more tightly than paying online.
 */
export const CHECKOUT_LIMITS = {
  /** Checkouts started by one visitor in an hour, paid or not. Covers normal retries. */
  attemptsPerHour: 15,
  /** Unpaid online checkouts one visitor can have holding stock at once, from other carts. */
  openUnpaidPerVisitor: 3,
  /** COD orders placed by one visitor in 24 hours. */
  codPerDay: 3,
  /** COD orders not yet delivered for one phone number or email. */
  openCodPerCustomer: 2,
} as const

export function codUnavailableReason(totalMinor: number): string | null {
  return totalMinor > COD_MAX_ORDER_MINOR
    ? `Cash on delivery is available for orders up to ₹${(COD_MAX_ORDER_MINOR / 100).toLocaleString('en-IN')}. Please pay online.`
    : null
}

/** "Paid", or for a COD order "Cash on delivery" until the cash is collected. */
export function paymentLabel(order: { status: OrderStatus; paymentMethod: PaymentMethod; cashCollected: boolean }): string {
  if (order.status === 'paid' && order.paymentMethod === 'cod') return order.cashCollected ? 'Cash collected' : 'Cash on delivery'
  return ORDER_STATUS_LABEL[order.status]
}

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

/** An order number as a customer types it: any case, with spaces, or without "SDK-". */
export function normalizeOrderNumber(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const compact = value.toUpperCase().replace(/[\s-]/g, '')
  const number = `SDK-${compact.length === 11 && compact.startsWith('SDK') ? compact.slice(3) : compact}`
  return isOrderNumber(number) ? number : null
}

/** The email or phone number given at checkout. Phones compare on their last 10 digits. */
export type OrderContact = { email: string; phone: null } | { email: null; phone: string }

export function parseOrderContact(value: unknown): OrderContact | null {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  if (trimmed.includes('@')) {
    return trimmed.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed) ? { email: trimmed.toLowerCase(), phone: null } : null
  }
  const digits = trimmed.replace(/\D/g, '')
  return /^[\d\s()+-]+$/.test(trimmed) && digits.length >= 10 && digits.length <= 15 ? { email: null, phone: digits.slice(-10) } : null
}

/** Failed order lookups a visitor may make in an hour, before further tries are refused. */
export const ORDER_LOOKUP_FAILURES_PER_HOUR = 10

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  pending_payment: 'Awaiting payment',
  paid: 'Paid',
  cancelled: 'Cancelled',
  expired: 'Payment window expired',
}

/**
 * What happens after payment. The store delivers with its own staff: an order slip is
 * printed, the parcel is handed to a delivery person, and staff record each step.
 */
export type FulfilmentStatus = 'ordered' | 'packing' | 'packed' | 'out_for_delivery' | 'delivered'

export const FULFILMENT_STEPS: FulfilmentStatus[] = ['ordered', 'packing', 'packed', 'out_for_delivery', 'delivered']

export const FULFILMENT_LABEL: Record<FulfilmentStatus, string> = {
  ordered: 'Ordered',
  packing: 'Packing',
  packed: 'Packed',
  out_for_delivery: 'Out for delivery',
  delivered: 'Delivered',
}

/** Labels for the owner's order screens, where "Ordered" means waiting to be packed. */
export const FULFILMENT_ADMIN_LABEL: Record<FulfilmentStatus, string> = {
  ordered: 'New',
  packing: 'Packing',
  packed: 'Packed',
  out_for_delivery: 'Out for delivery',
  delivered: 'Delivered',
}

export function isFulfilmentStatus(value: unknown): value is FulfilmentStatus {
  return typeof value === 'string' && (FULFILMENT_STEPS as string[]).includes(value)
}

export interface DispatchInput {
  deliveryPerson: string
  deliveryPersonPhone: string
  receivedBy: string
}

const text = (value: unknown, max: number) => (typeof value === 'string' ? value.trim().replace(/\s+/g, ' ').slice(0, max) : '')

/** Accepts a 10-digit Indian mobile number, with or without +91 or a leading 0. */
export function normalizeIndianPhone(value: string): string | null {
  const digits = value.replace(/\D/g, '').replace(/^(91|0)(?=\d{10}$)/, '')
  return /^[6-9]\d{9}$/.test(digits) ? digits : null
}

/**
 * Checks a staff update to an order's delivery step. Packing steps can be skipped,
 * but an order goes out for delivery with a named delivery person, and is delivered
 * only from "out for delivery", once that person reports the handover. Any step can
 * go back one, to correct a mistake.
 */
export function validateFulfilmentChange(input: {
  orderStatus: OrderStatus
  from: FulfilmentStatus
  to: unknown
  dispatch?: Partial<Record<keyof DispatchInput, unknown>>
}): { ok: true; to: FulfilmentStatus; dispatch: DispatchInput; forward: boolean } | { ok: false; message: string } {
  if (input.orderStatus !== 'paid') return { ok: false, message: 'Only paid orders can be packed or delivered.' }
  if (!isFulfilmentStatus(input.to)) return { ok: false, message: 'Choose a valid status.' }
  const distance = FULFILMENT_STEPS.indexOf(input.to) - FULFILMENT_STEPS.indexOf(input.from)
  if (distance === 0) return { ok: false, message: 'The order already has this status.' }
  if (distance < -1) return { ok: false, message: 'Go back one step at a time.' }
  if (input.to === 'delivered' && input.from !== 'out_for_delivery') {
    return { ok: false, message: 'Send the order out for delivery first. It is marked delivered once the delivery person confirms the handover.' }
  }
  const dispatch = {
    deliveryPerson: text(input.dispatch?.deliveryPerson, 80),
    deliveryPersonPhone: text(input.dispatch?.deliveryPersonPhone, 20),
    receivedBy: text(input.dispatch?.receivedBy, 80),
  }
  if (input.to === 'out_for_delivery' && distance > 0) {
    if (dispatch.deliveryPerson.length < 2) return { ok: false, message: 'Enter the name of the delivery person taking this order.' }
    if (dispatch.deliveryPersonPhone) {
      const phone = normalizeIndianPhone(dispatch.deliveryPersonPhone)
      if (!phone) return { ok: false, message: 'Enter a valid 10-digit mobile number for the delivery person, or leave it empty.' }
      dispatch.deliveryPersonPhone = phone
    }
  }
  return { ok: true, to: input.to, dispatch, forward: distance > 0 }
}

/** Today's date in India as YYYY-MM-DD. */
export function indiaToday(now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now)
}

const DAY_MS = 86_400_000
const isoDate = /^\d{4}-\d{2}-\d{2}$/
const toDayNumber = (date: string) => Date.parse(`${date}T00:00:00Z`) / DAY_MS

/**
 * Checks a delivery date typed by staff: a real date from today up to 60 days ahead.
 * Used for both the expected date and the revised date of a delayed order.
 */
export function validateDeliveryDate(value: unknown, today = indiaToday()): { ok: true; date: string } | { ok: false; message: string } {
  const date = typeof value === 'string' ? value.trim() : ''
  if (!isoDate.test(date) || Number.isNaN(toDayNumber(date)) || new Date(`${date}T00:00:00Z`).toISOString().slice(0, 10) !== date) {
    return { ok: false, message: 'Choose a valid date.' }
  }
  const ahead = toDayNumber(date) - toDayNumber(today)
  if (ahead < 0) return { ok: false, message: 'The date cannot be in the past.' }
  if (ahead > 60) return { ok: false, message: 'Choose a date within the next 60 days.' }
  return { ok: true, date }
}

export type DeliveryOutlook =
  | { kind: 'delivered' }
  | { kind: 'delayed'; date: string }
  | { kind: 'expected'; date: string }
  /** Past the expected date with no delay recorded. Staff should mark the delay. */
  | { kind: 'overdue'; date: string }
  | { kind: 'unknown' }

/** Where a paid order stands against its delivery date. */
export function deliveryOutlook(order: { fulfilment: FulfilmentStatus; expectedOn: string | null; revisedOn: string | null }, today = indiaToday()): DeliveryOutlook {
  if (order.fulfilment === 'delivered') return { kind: 'delivered' }
  if (order.revisedOn) return { kind: 'delayed', date: order.revisedOn }
  if (!order.expectedOn) return { kind: 'unknown' }
  return order.expectedOn < today ? { kind: 'overdue', date: order.expectedOn } : { kind: 'expected', date: order.expectedOn }
}

const deliveryDay = new Intl.DateTimeFormat('en-IN', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })

/** "Tue, 15 Dec" for a YYYY-MM-DD delivery date. */
export function formatDeliveryDate(date: string): string {
  return deliveryDay.format(new Date(`${date}T00:00:00Z`))
}

/** Parses an on-hand stock count typed by staff. Never below what is held for unpaid orders. */
export function parseStockCount(value: unknown, reserved: number): { ok: true; count: number } | { ok: false; message: string } {
  const raw = typeof value === 'number' ? String(value) : typeof value === 'string' ? value.trim() : ''
  if (!/^\d{1,6}$/.test(raw)) return { ok: false, message: 'Enter a whole number from 0 to 999999.' }
  const count = Number(raw)
  if (count < reserved) return { ok: false, message: `At least ${reserved} ${reserved === 1 ? 'is' : 'are'} held for orders awaiting payment.` }
  return { ok: true, count }
}
