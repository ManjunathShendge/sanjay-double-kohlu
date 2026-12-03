import 'server-only'

const API = 'https://api.razorpay.com/v1'

export interface RazorpayOrder {
  id: string
  amount: number
  currency: string
  receipt: string
  status: string
}

export interface RazorpayPayment {
  id: string
  order_id: string
  amount: number
  currency: string
  status: 'created' | 'authorized' | 'captured' | 'refunded' | 'failed'
}

export function hasRazorpayConfig() {
  return Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET)
}

/** The key ID is public and is passed to Razorpay Checkout in the browser. */
export function getRazorpayKeyId() {
  return process.env.RAZORPAY_KEY_ID ?? ''
}

export function getRazorpayKeySecret() {
  return process.env.RAZORPAY_KEY_SECRET ?? ''
}

async function razorpay<T>(path: string, init: { method?: 'GET' | 'POST'; body?: unknown } = {}): Promise<T> {
  const credentials = Buffer.from(`${getRazorpayKeyId()}:${getRazorpayKeySecret()}`).toString('base64')
  const response = await fetch(`${API}${path}`, {
    method: init.method ?? 'GET',
    headers: {
      Authorization: `Basic ${credentials}`,
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: init.body ? JSON.stringify(init.body) : undefined,
    cache: 'no-store',
    signal: AbortSignal.timeout(15_000),
  })
  if (!response.ok) {
    const detail = await response.text().catch(() => '')
    throw new Error(`Razorpay ${init.method ?? 'GET'} ${path} failed with ${response.status}: ${detail.slice(0, 300)}`)
  }
  return response.json() as Promise<T>
}

export function createRazorpayOrder(input: { amountMinor: number; receipt: string; notes: Record<string, string> }) {
  return razorpay<RazorpayOrder>('/orders', {
    method: 'POST',
    body: { amount: input.amountMinor, currency: 'INR', receipt: input.receipt, notes: input.notes },
  })
}

export function fetchRazorpayPayment(paymentId: string) {
  return razorpay<RazorpayPayment>(`/payments/${encodeURIComponent(paymentId)}`)
}

/** Needed only when automatic capture is switched off in the Razorpay dashboard. */
export function captureRazorpayPayment(paymentId: string, amountMinor: number) {
  return razorpay<RazorpayPayment>(`/payments/${encodeURIComponent(paymentId)}/capture`, {
    method: 'POST',
    body: { amount: amountMinor, currency: 'INR' },
  })
}
