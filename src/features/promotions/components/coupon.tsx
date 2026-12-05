'use client'

import { Loader2, Tag, X } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'

import { useCart } from '@/features/cart/components/cart-provider'
import { formatINRMinor } from '@/lib/utils/format'

import { quoteCartAction } from '../actions'
import { normalizeCode, type Deduction, type PromotionQuote } from '../model'

/**
 * The offers on the current cart, priced by the server whenever the cart or the code
 * changes. `pending` stays true until the quote matches what is on screen.
 */
export function useCartQuote() {
  const { lines, couponCode, isHydrated } = useCart()
  const request = useMemo(() => lines.filter((line) => line.available).map(({ sku, quantity }) => ({ sku, quantity })), [lines])
  const key = JSON.stringify([request, couponCode])
  const [result, setResult] = useState<{ key: string; quote: PromotionQuote | null } | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!isHydrated || !request.length) return
    let cancelled = false
    // A short pause lets quick quantity taps settle into one request.
    const timer = window.setTimeout(() => {
      quoteCartAction(request, couponCode)
        .then((quote) => { if (!cancelled) setResult({ key, quote }) })
        .catch(() => { if (!cancelled) setResult({ key, quote: null }) })
    }, 300)
    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [key, request, couponCode, isHydrated, attempt])

  const settled = result?.key === key
  return {
    quote: request.length && settled ? result.quote : null,
    pending: request.length > 0 && !settled,
    /** Prices the cart again, for example after checkout reports that the offers changed. */
    refresh: () => setAttempt((current) => current + 1),
  }
}

export const offerSavings = (quote: PromotionQuote | null) => (quote ? quote.itemDiscountMinor + quote.shippingDiscountMinor : 0)

export function CouponField({ quote, pending }: { quote: PromotionQuote | null; pending: boolean }) {
  const { couponCode, setCouponCode } = useCart()
  const [draft, setDraft] = useState('')
  const saving = quote?.deductions.find((deduction) => deduction.code === couponCode)

  if (couponCode) {
    return (
      <div className="mt-5 border-t border-line pt-5">
        <div className="flex items-center justify-between gap-3">
          <span className="inline-flex items-center gap-2 rounded-full border border-gold/50 bg-gold-soft px-3 py-1 font-mono text-sm text-navy">
            <Tag aria-hidden className="size-3.5 text-gold-ink" />{couponCode}
          </span>
          <button type="button" onClick={() => setCouponCode('')} className="inline-flex min-h-11 cursor-pointer items-center gap-1 text-sm text-muted underline-offset-4 hover:text-navy hover:underline">
            <X aria-hidden className="size-3.5" /> Remove
          </button>
        </div>
        <p role="status" aria-live="polite" className={saving || pending ? 'mt-2 text-xs text-navy' : 'mt-2 text-xs text-crimson'}>
          {pending ? <span className="inline-flex items-center gap-1.5"><Loader2 aria-hidden className="size-3 animate-spin" /> Checking the code…</span>
            : saving ? `Code applied. You save ${formatINRMinor(saving.amountMinor)}.`
            : quote?.couponError ?? 'This code could not be checked. Try again in a moment.'}
        </p>
      </div>
    )
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        const code = normalizeCode(draft)
        if (code) setCouponCode(code)
        setDraft('')
      }}
      className="mt-5 border-t border-line pt-5"
    >
      <label htmlFor="coupon-code" className="mb-2 block text-xs font-medium text-navy">Have a coupon code?</label>
      <div className="flex gap-2">
        <input id="coupon-code" value={draft} onChange={(event) => setDraft(event.target.value)} maxLength={30} autoComplete="off" autoCapitalize="characters"
          className="h-11 min-w-0 flex-1 rounded-btn border border-line bg-white px-3.5 font-mono text-sm uppercase text-navy outline-none focus:border-gold" />
        <button type="submit" disabled={!draft.trim()}
          className="inline-flex h-11 cursor-pointer items-center rounded-btn border border-navy px-4 text-xs font-medium uppercase tracking-[0.14em] text-navy transition-colors hover:bg-navy hover:text-white disabled:cursor-default disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-navy">
          Apply
        </button>
      </div>
    </form>
  )
}

/** One summary row per saving, in the order they were calculated. */
export function OfferRows({ deductions = [] }: { deductions?: Deduction[] }) {
  return deductions.map((deduction) => (
    <div key={deduction.promotionId} className="flex items-center justify-between gap-4">
      <dt className="min-w-0 text-gold-ink">{deduction.name}{deduction.code && <span className="font-mono text-xs"> ({deduction.code})</span>}</dt>
      <dd className="shrink-0 text-gold-ink">−{formatINRMinor(deduction.amountMinor)}</dd>
    </div>
  ))
}
