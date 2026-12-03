'use client'

import { Check, Loader2, PackageCheck, RotateCcw, Truck } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'

import { FULFILMENT_ADMIN_LABEL, FULFILMENT_STEPS, type FulfilmentStatus } from '@/features/orders/model'
import { cn } from '@/lib/utils/format'

import { changeFulfilmentAction, resolveReviewAction, saveStaffNoteAction } from '../actions'

type Result = { ok: boolean; message: string } | null

function useAdminAction() {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [result, setResult] = useState<Result>(null)
  function run(action: () => Promise<{ ok: boolean; message: string }>, onSuccess?: () => void) {
    setResult(null)
    startTransition(async () => {
      try {
        const next = await action()
        setResult(next)
        if (next.ok) {
          onSuccess?.()
          router.refresh()
        }
      } catch {
        setResult({ ok: false, message: 'Could not save. Check your connection and try again.' })
      }
    })
  }
  return { pending, result, run }
}

function Message({ result }: { result: Result }) {
  if (!result) return null
  return <p role={result.ok ? 'status' : 'alert'} className={cn('mt-3 text-sm', result.ok ? 'text-emerald-800' : 'text-crimson')}>{result.message}</p>
}

const inputClass = 'h-11 w-full rounded-btn border border-line bg-white px-3.5 text-sm text-navy outline-none focus:border-gold'

/** Step tracker with the next action, the shipping form, and a one-step undo. */
export function FulfilmentPanel({
  orderNumber, status, paid, shipment,
}: {
  orderNumber: string
  status: FulfilmentStatus
  paid: boolean
  shipment: { courier: string; trackingNumber: string; trackingUrl: string }
}) {
  const { pending, result, run } = useAdminAction()
  const [courier, setCourier] = useState(shipment.courier)
  const [trackingNumber, setTrackingNumber] = useState(shipment.trackingNumber)
  const [trackingUrl, setTrackingUrl] = useState(shipment.trackingUrl)
  const index = FULFILMENT_STEPS.indexOf(status)
  const next = FULFILMENT_STEPS[index + 1] as FulfilmentStatus | undefined
  const previous = index > 0 ? FULFILMENT_STEPS[index - 1] : undefined

  const move = (to: FulfilmentStatus) => run(() => changeFulfilmentAction({ orderNumber, to, courier, trackingNumber, trackingUrl }))

  return (
    <section aria-labelledby="fulfilment-heading" className="rounded-card border border-line bg-surface p-6">
      <h2 id="fulfilment-heading" className="font-display text-3xl text-navy">Fulfilment</h2>
      <ol className="mt-5 grid grid-cols-4 gap-2">
        {FULFILMENT_STEPS.map((step, i) => (
          <li key={step} className="text-center">
            <span className={cn('mx-auto grid size-9 place-items-center rounded-full border text-sm', i < index || (i === index && step === 'delivered') ? 'border-navy bg-navy text-white' : i === index ? 'border-gold bg-gold-soft text-gold-ink' : 'border-line text-muted')}>
              {i < index || (i === index && step === 'delivered') ? <Check aria-hidden className="size-4" /> : i + 1}
            </span>
            <span className={cn('mt-2 block text-xs', i === index ? 'font-medium text-navy' : 'text-muted')}>
              {FULFILMENT_ADMIN_LABEL[step]}{i === index && <span className="sr-only"> (current)</span>}
            </span>
          </li>
        ))}
      </ol>

      {!paid ? (
        <p className="mt-6 rounded-btn bg-parchment px-4 py-3 text-sm text-muted">Fulfilment opens once the order is paid.</p>
      ) : (
        <div className="mt-6 space-y-4">
          {/* Needed to ship: either the next step, or "Pack & ship now" straight from the queue. */}
          {(next === 'shipped' || status === 'unfulfilled') && (
            <fieldset className="grid gap-3 rounded-btn border border-line p-4 sm:grid-cols-2">
              <legend className="px-1 text-xs font-medium uppercase tracking-[0.16em] text-navy">Shipment details</legend>
              <label className="text-xs text-muted">Courier
                <input value={courier} onChange={(event) => setCourier(event.target.value)} placeholder="e.g. Delhivery" maxLength={80} className={cn(inputClass, 'mt-1')} />
              </label>
              <label className="text-xs text-muted">Tracking number <span className="text-crimson">*</span>
                <input value={trackingNumber} onChange={(event) => setTrackingNumber(event.target.value)} placeholder="AWB / consignment no." maxLength={80} className={cn(inputClass, 'mt-1')} />
              </label>
              <label className="text-xs text-muted sm:col-span-2">Tracking link (optional)
                <input value={trackingUrl} onChange={(event) => setTrackingUrl(event.target.value)} placeholder="https://…" maxLength={500} inputMode="url" className={cn(inputClass, 'mt-1')} />
              </label>
            </fieldset>
          )}

          <div className="flex flex-wrap gap-3">
            {next && (
              <button type="button" disabled={pending} onClick={() => move(next)}
                className="inline-flex h-12 cursor-pointer items-center gap-2 rounded-btn bg-navy px-6 text-label font-medium uppercase tracking-[0.16em] text-white transition-colors hover:bg-navy-deep disabled:opacity-60">
                {pending ? <Loader2 aria-hidden className="size-4 animate-spin" /> : next === 'shipped' ? <Truck aria-hidden className="size-4" /> : <PackageCheck aria-hidden className="size-4" />}
                Mark {FULFILMENT_ADMIN_LABEL[next].toLowerCase()}
              </button>
            )}
            {status === 'unfulfilled' && (
              <button type="button" disabled={pending} onClick={() => move('shipped')}
                className="inline-flex h-12 cursor-pointer items-center gap-2 rounded-btn border border-navy px-5 text-label font-medium uppercase tracking-[0.16em] text-navy transition-colors hover:bg-navy hover:text-white disabled:opacity-60">
                <Truck aria-hidden className="size-4" /> Pack & ship now
              </button>
            )}
            {previous && (
              <button type="button" disabled={pending} onClick={() => move(previous)}
                className="inline-flex h-12 cursor-pointer items-center gap-2 px-2 text-sm text-muted underline-offset-4 hover:text-navy hover:underline disabled:opacity-60">
                <RotateCcw aria-hidden className="size-3.5" /> Back to {FULFILMENT_ADMIN_LABEL[previous].toLowerCase()}
              </button>
            )}
          </div>
        </div>
      )}
      <Message result={result} />
    </section>
  )
}

export function StaffNote({ orderNumber, note }: { orderNumber: string; note: string }) {
  const { pending, result, run } = useAdminAction()
  const [value, setValue] = useState(note)
  return (
    <section aria-labelledby="note-heading" className="rounded-card border border-line bg-surface p-6">
      <h2 id="note-heading" className="font-display text-2xl text-navy">Staff note</h2>
      <p className="mt-1 text-xs text-muted">Only staff see this.</p>
      <label htmlFor="staff-note" className="sr-only">Staff note</label>
      <textarea id="staff-note" value={value} onChange={(event) => setValue(event.target.value)} rows={3} maxLength={2000}
        className="mt-3 w-full resize-y rounded-btn border border-line bg-white px-3.5 py-2.5 text-sm text-navy outline-none focus:border-gold" />
      <button type="button" disabled={pending || value === note} onClick={() => run(() => saveStaffNoteAction({ orderNumber, note: value }))}
        className="mt-3 inline-flex h-10 cursor-pointer items-center gap-2 rounded-btn border border-navy px-4 text-xs font-medium uppercase tracking-[0.16em] text-navy transition-colors hover:bg-navy hover:text-white disabled:cursor-default disabled:border-line disabled:text-muted disabled:hover:bg-transparent">
        {pending && <Loader2 aria-hidden className="size-3.5 animate-spin" />}Save note
      </button>
      <Message result={result} />
    </section>
  )
}

export function ResolveReview({ orderNumber }: { orderNumber: string }) {
  const { pending, result, run } = useAdminAction()
  return (
    <div>
      <button type="button" disabled={pending} onClick={() => run(() => resolveReviewAction({ orderNumber }))}
        className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-btn bg-white px-4 text-xs font-medium uppercase tracking-[0.16em] text-crimson transition-colors hover:bg-parchment disabled:opacity-60">
        {pending ? <Loader2 aria-hidden className="size-3.5 animate-spin" /> : <Check aria-hidden className="size-3.5" />}Mark as reviewed
      </button>
      <Message result={result} />
    </div>
  )
}
