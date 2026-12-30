'use client'

import { useState, useSyncExternalStore } from 'react'
import { openRazorpayCheckout } from '@/features/payments/components/razorpay-checkout'
import { confirmPaymentAction } from '@/features/checkout/actions'
import type { StartCheckoutResult } from '@/features/checkout/server/mutations'

type Payment = Extract<StartCheckoutResult, { ok: true; paymentMethod: 'online' }>['payment']
type Payload = { orderNumber: string; payment: Payment }

/** The app passes the order in the URL fragment, which never reaches the server. */
function parse(hash: string): Payload | null {
  try {
    const data = JSON.parse(decodeURIComponent(hash.slice(1)))
    if (!/^SDK-[A-HJ-NP-Z2-9]{8}$/.test(data.orderNumber) || typeof data.payment?.keyId !== 'string' || typeof data.payment?.razorpayOrderId !== 'string' || !Number.isSafeInteger(data.payment.amountMinor) || data.payment.amountMinor < 1) return null
    return data
  } catch { return null }
}
const subscribe = (onChange: () => void) => { window.addEventListener('hashchange', onChange); return () => window.removeEventListener('hashchange', onChange) }

export default function MobilePayment() {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash, () => null)
  const payload = hash === null ? null : parse(hash)
  const [status, setMessage] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [complete, setComplete] = useState(false)
  const message = status ?? (hash === null ? 'Loading your payment…' : payload
    ? 'Continue to Razorpay to pay securely. You will return to the app to view your order.'
    : 'Open payment from your cart in the app. This payment link is missing or expired.')
  async function pay() {
    if (!payload || busy) return
    setBusy(true)
    try {
      const p = payload.payment
      const outcome = await openRazorpayCheckout({ key: p.keyId, order_id: p.razorpayOrderId, amount: p.amountMinor,
        currency: 'INR', name: 'Sanjay Kohlu Wale India Private Limited', timeout: p.timeoutSeconds, prefill: p.prefill, theme: { color: '#13205a' } }, setMessage)
      if (outcome.status === 'dismissed') { setMessage('Payment was closed. Return to the app to check your order or try again.'); return }
      const result = await confirmPaymentAction({ razorpayOrderId: outcome.response.razorpay_order_id,
        razorpayPaymentId: outcome.response.razorpay_payment_id, signature: outcome.response.razorpay_signature })
      if (!result.ok) { setMessage(result.message); return }
      setComplete(true); setMessage('Payment response received. Return to the app for the verified order status.')
      window.location.href = `sanjaykohlu://payment-return?number=${encodeURIComponent(result.orderNumber)}`
    } catch { setMessage('Could not complete payment verification. If money was debited, check your order in the app before retrying.') }
    finally { setBusy(false) }
  }
  return <main className="mx-auto flex min-h-screen max-w-lg flex-col justify-center gap-6 px-6 py-12">
    <p className="text-sm uppercase tracking-widest text-gold-ink">Sanjay Kohlu Wale India Private Limited</p><h1 className="font-display text-4xl text-navy">Secure payment</h1>
    <p role="status" className="text-muted">{message}</p>
    {payload && <><p className="text-sm text-muted">Order {payload.orderNumber}</p>{!complete && <button disabled={busy} onClick={pay} className="min-h-12 rounded bg-navy px-6 py-4 text-white disabled:opacity-50">{busy ? 'Processing…' : 'Continue to payment'}</button>}
      <a className="py-4 text-center text-navy underline" href={`sanjaykohlu://payment-return?number=${encodeURIComponent(payload.orderNumber)}`}>Return to app</a></>}
  </main>
}
