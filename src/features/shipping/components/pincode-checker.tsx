'use client'

import { CircleAlert, CircleCheck, MapPin } from 'lucide-react'
import { useId, useState, useSyncExternalStore, useTransition, type FormEvent } from 'react'

import { cn } from '@/lib/utils/format'

import { checkPincodeAction } from '../actions'
import type { PincodeCheck } from '../pincodes'
import { readSavedPincode, savePincode } from '../saved-pincode'

const subscribeToNothing = () => () => {}

/** Lets a shopper check whether we deliver to their pincode before adding to cart. */
export function PincodeChecker({ className }: { className?: string }) {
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
        const next = await checkPincodeAction(pincode)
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
                ? <>We deliver to <strong className="font-medium">{result.pincode}</strong>{result.estimate ? <> in <strong className="font-medium">{result.estimate}</strong></> : null}.</>
                : result.message}
            </span>
          </p>
        )}
      </div>
    </form>
  )
}
