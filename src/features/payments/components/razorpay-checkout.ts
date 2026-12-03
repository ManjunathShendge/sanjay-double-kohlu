'use client'

const SCRIPT_URL = 'https://checkout.razorpay.com/v1/checkout.js'

export interface RazorpaySuccess {
  razorpay_order_id: string
  razorpay_payment_id: string
  razorpay_signature: string
}

interface RazorpayOptions {
  key: string
  order_id: string
  amount: number
  currency: string
  name: string
  description?: string
  timeout?: number
  prefill?: { name?: string; email?: string; contact?: string }
  theme?: { color?: string }
  handler: (response: RazorpaySuccess) => void
  modal?: { ondismiss?: () => void; confirm_close?: boolean }
}

interface RazorpayInstance {
  open: () => void
  on: (event: 'payment.failed', callback: (response: { error?: { description?: string } }) => void) => void
}

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayOptions) => RazorpayInstance
  }
}

let loading: Promise<void> | null = null

function loadScript() {
  if (window.Razorpay) return Promise.resolve()
  loading ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement('script')
    script.src = SCRIPT_URL
    script.async = true
    script.onload = () => resolve()
    script.onerror = () => {
      loading = null
      script.remove()
      reject(new Error('Could not load Razorpay Checkout.'))
    }
    document.body.appendChild(script)
  })
  return loading
}

export type RazorpayOutcome =
  | { status: 'paid'; response: RazorpaySuccess }
  | { status: 'dismissed' }

/**
 * Opens the Razorpay payment modal. Resolves once the customer pays or closes the
 * modal; individual failed attempts are reported through onFailure while it stays open.
 */
export async function openRazorpayCheckout(
  options: Omit<RazorpayOptions, 'handler' | 'modal'>,
  onFailure: (message: string) => void,
): Promise<RazorpayOutcome> {
  await loadScript()
  const Razorpay = window.Razorpay
  if (!Razorpay) throw new Error('Razorpay Checkout is unavailable.')
  return new Promise((resolve) => {
    const checkout = new Razorpay({
      ...options,
      handler: (response) => resolve({ status: 'paid', response }),
      modal: { ondismiss: () => resolve({ status: 'dismissed' }), confirm_close: true },
    })
    checkout.on('payment.failed', (response) => {
      onFailure(response.error?.description ?? 'The payment did not go through.')
    })
    checkout.open()
  })
}
