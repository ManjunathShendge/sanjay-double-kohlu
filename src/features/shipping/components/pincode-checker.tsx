'use client'

import { CircleAlert, CircleCheck, MapPin, MessageCircle } from 'lucide-react'
import { useId, useState, useSyncExternalStore, useTransition, type FormEvent } from 'react'

import { cn } from '@/lib/utils/format'

import { checkPincodeAction } from '../actions'
import type { PincodeCheck } from '../pincodes'
import { readSavedPincode, savePincode } from '../saved-pincode'

const subscribeToNothing = () => () => {}

/** WhatsApp chat link with a ready-written question about delivering a product to a pincode. */
function whatsappLink(number: string, pincode: string, productName?: string) {
  const text = productName
    ? `Hello, I would like to order ${productName}. Can you deliver it to pincode ${pincode}?`
    : `Hello, can you deliver to pincode ${pincode}?`
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`
}

/**
 * Lets a shopper check whether we deliver to their pincode before adding to cart. Given a
 * product, it checks that product, since some products go to fewer areas than others.
 */
export function PincodeChecker({ className, productSlug, productName }: { className?: string; productSlug?: string; productName?: string }) {
  const id = useId()
  // Starts from the last pincode checked in this browser; empty on the server.
  const saved = useSyncExternalStore(subscribeToNothing, readSavedPincode, () => '')
  const [typed, setPincode] = useState<string | null>(null)
  const pincode = typed ?? saved
  const [result, setResult] = useState<PincodeCheck | null>(null)
  const [pending, startTransition] = useTransition()

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    startTransition(async () => {
      try {
        const next = await checkPincodeAction(pincode, productSlug)
        setResult(next)
        if (next.status !== 'invalid') savePincode(next.pincode)
      } catch {
        setResult({ status: 'invalid', message: 'Could not check right now. Please try again.' })
      }
    })
  }

  return (
    <form onSubmit={submit} noValidate className={cn('rounded-card border border-line bg-surface p-5', className)}>
      <label htmlFor={`${id}-pincode`} className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.16em] text-navy">
        <MapPin aria-hidden className="size-4 text-gold-ink" />
        Check delivery
      </label>
      <div className="mt-3 flex gap-2">
        <input
          id={`${id}-pincode`}
          name="pincode"
          value={pincode}
          onChange={(event) => {
            setPincode(event.target.value)
            setResult(null)
          }}
          inputMode="numeric"
          autoComplete="postal-code"
          maxLength={7}
          placeholder="Enter pincode"
          aria-invalid={result?.status === 'invalid' || result?.status === 'unavailable'}
          aria-describedby={result ? `${id}-result` : undefined}
          className="h-12 min-w-0 flex-1 rounded-btn border border-line bg-ivory px-4 text-sm tracking-[0.12em] text-navy outline-none placeholder:tracking-normal placeholder:text-muted focus:border-gold"
        />
        <button
          type="submit"
          disabled={pending || !pincode.trim()}
          className="h-12 shrink-0 cursor-pointer rounded-btn border border-navy px-5 text-label font-medium uppercase tracking-[0.18em] text-navy transition-colors hover:bg-navy hover:text-white disabled:cursor-default disabled:opacity-50 disabled:hover:bg-transparent disabled:hover:text-navy"
        >
          {pending ? 'Checking…' : 'Check'}
        </button>
      </div>
      <div id={`${id}-result`} aria-live="polite">
        {result && (
          <p className={cn('mt-3 flex items-start gap-2 text-sm', result.status === 'available' ? 'text-navy' : 'text-crimson')}>
            {result.status === 'available'
              ? <CircleCheck aria-hidden className="mt-0.5 size-4 shrink-0 text-gold-ink" />
              : <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />}
            <span>
              {result.status === 'available'
                ? <>We deliver to <strong className="font-medium">{result.pincode}</strong>.{result.estimate ? <> Delivery time: <strong className="font-medium">{result.estimate}</strong>.</> : null}</>
                : result.message}
            </span>
          </p>
        )}
        {result?.status === 'unavailable' && result.whatsapp && (
          <a
            href={whatsappLink(result.whatsapp, result.pincode, productName)}
            target="_blank"
            rel="noreferrer"
            className="mt-3 inline-flex h-11 items-center gap-2 rounded-btn bg-navy px-5 text-label font-medium uppercase tracking-[0.16em] text-white transition-colors hover:bg-navy-deep"
          >
            <MessageCircle aria-hidden className="size-4" />Contact us on WhatsApp
          </a>
        )}
      </div>
    </form>
  )
}
