'use client'

import { Ban, Banknote, CalendarClock, Check, Loader2, PackageCheck, PackageOpen, RotateCcw, Truck } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useId, useState, useTransition } from 'react'

import {
  FULFILMENT_ADMIN_LABEL,
  FULFILMENT_STEPS,
  formatDeliveryDate,
  indiaToday,
  type FulfilmentStatus,
} from '@/features/orders/model'
import { cn, formatINRMinor } from '@/lib/utils/format'

import {
  cancelCodOrderAction,
  changeFulfilmentAction,
  clearDelayAction,
  markDelayedAction,
  resolveReviewAction,
  saveStaffNoteAction,
  setExpectedDateAction,
} from '../actions'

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
  return <p role={result.ok ? 'status' : 'alert'} className={cn('mt-3 text-sm', result.ok ? 'text-navy' : 'text-crimson')}>{result.message}</p>
}

const inputClass = 'h-11 w-full rounded-btn border border-line bg-white px-3.5 text-sm text-navy outline-none focus:border-gold'
const primaryButton = 'inline-flex h-12 cursor-pointer items-center gap-2 rounded-btn bg-navy px-6 text-label font-medium uppercase tracking-[0.16em] text-white transition-colors hover:bg-navy-deep disabled:cursor-default disabled:opacity-60'
const secondaryButton = 'inline-flex h-12 cursor-pointer items-center gap-2 rounded-btn border border-navy px-5 text-label font-medium uppercase tracking-[0.16em] text-navy transition-colors hover:bg-navy hover:text-white disabled:cursor-default disabled:opacity-60'
const smallButton = 'inline-flex h-10 cursor-pointer items-center gap-2 rounded-btn border border-navy px-4 text-xs font-medium uppercase tracking-[0.16em] text-navy transition-colors hover:bg-navy hover:text-white disabled:cursor-default disabled:border-line disabled:text-muted disabled:hover:bg-transparent'

/**
 * The delivery steps with the action for the current one. Going out for delivery
 * records who took the parcel; "delivered" needs the delivery person's confirmation.
 */
export function FulfilmentPanel({
  orderNumber, status, paid, cashDueMinor, cashCollected, deliveryPerson, deliveryPersonPhone, receivedBy, people,
}: {
  orderNumber: string
  status: FulfilmentStatus
  paid: boolean
  /** Cash the delivery person collects for a COD order, or 0. */
  cashDueMinor: number
  cashCollected: boolean
  deliveryPerson: string | null
  deliveryPersonPhone: string | null
  receivedBy: string | null
  /** Recent delivery people, suggested when dispatching. */
  people: Array<{ name: string; phone: string | null }>
}) {
  const id = useId()
  const { pending, result, run } = useAdminAction()
  const [person, setPerson] = useState('')
  const [phone, setPhone] = useState('')
  const [received, setReceived] = useState('')
  const [confirmed, setConfirmed] = useState(false)
  const index = FULFILMENT_STEPS.indexOf(status)
  const previous = index > 0 ? FULFILMENT_STEPS[index - 1] : undefined

  const move = (to: FulfilmentStatus) => run(() => changeFulfilmentAction({
    orderNumber, to, deliveryPerson: person, deliveryPersonPhone: phone, receivedBy: received,
  }))

  // Picking a known delivery person fills in their number.
  function choosePerson(value: string) {
    setPerson(value)
    const known = people.find((candidate) => candidate.name.toLowerCase() === value.trim().toLowerCase())
    if (known?.phone && !phone) setPhone(known.phone)
  }

  return (
    <section aria-labelledby="fulfilment-heading" className="rounded-card border border-line bg-surface p-6">
      <h2 id="fulfilment-heading" className="font-display text-3xl text-navy">Delivery</h2>
      <ol className="mt-5 grid grid-cols-5 gap-1">
        {FULFILMENT_STEPS.map((step, i) => {
          const done = i < index || (i === index && step === 'delivered')
          return (
            <li key={step} className="text-center">
              <span className={cn('mx-auto grid size-9 place-items-center rounded-full border text-sm', done ? 'border-navy bg-navy text-white' : i === index ? 'border-gold bg-gold-soft text-gold-ink' : 'border-line text-muted')}>
                {done ? <Check aria-hidden className="size-4" /> : i + 1}
              </span>
              <span className={cn('mt-2 block text-xs leading-tight', i === index ? 'font-medium text-navy' : 'text-muted')}>
                {FULFILMENT_ADMIN_LABEL[step]}{i === index && <span className="sr-only"> (current)</span>}
              </span>
            </li>
          )
        })}
      </ol>

      {!paid ? (
        <p className="mt-6 rounded-btn bg-parchment px-4 py-3 text-sm text-muted">Delivery opens once the order is paid.</p>
      ) : (
        <div className="mt-6 space-y-4">
          {(status === 'ordered' || status === 'packing') && (
            <div className="flex flex-wrap gap-3">
              {status === 'ordered' && (
                <button type="button" disabled={pending} onClick={() => move('packing')} className={primaryButton}>
                  {pending ? <Loader2 aria-hidden className="size-4 animate-spin" /> : <PackageOpen aria-hidden className="size-4" />}Start packing
                </button>
              )}
              <button type="button" disabled={pending} onClick={() => move('packed')} className={status === 'ordered' ? secondaryButton : primaryButton}>
                {pending && status === 'packing' ? <Loader2 aria-hidden className="size-4 animate-spin" /> : <PackageCheck aria-hidden className="size-4" />}Mark packed
              </button>
            </div>
          )}

          {status === 'packed' && (
            <form onSubmit={(event) => { event.preventDefault(); move('out_for_delivery') }} className="grid gap-3 rounded-btn border border-line p-4 sm:grid-cols-2">
              <p className="text-xs font-medium uppercase tracking-[0.16em] text-navy sm:col-span-2">Hand over for delivery</p>
              <label className="text-xs text-muted">Delivery person <span className="text-crimson">*</span>
                <input value={person} onChange={(event) => choosePerson(event.target.value)} list={`${id}-people`} required minLength={2} maxLength={80} autoComplete="off" className={cn(inputClass, 'mt-1')} />
                <datalist id={`${id}-people`}>{people.map((candidate) => <option key={candidate.name} value={candidate.name} />)}</datalist>
              </label>
              <label className="text-xs text-muted">Their mobile (shown to the customer)
                <input value={phone} onChange={(event) => setPhone(event.target.value)} inputMode="tel" maxLength={20} placeholder="10-digit number" className={cn(inputClass, 'mt-1')} />
              </label>
              <div className="sm:col-span-2">
                <button type="submit" disabled={pending} className={primaryButton}>
                  {pending ? <Loader2 aria-hidden className="size-4 animate-spin" /> : <Truck aria-hidden className="size-4" />}Send out for delivery
                </button>
              </div>
            </form>
          )}

          {status === 'out_for_delivery' && (
            <form onSubmit={(event) => { event.preventDefault(); if (confirmed) move('delivered') }} className="space-y-3 rounded-btn border border-line p-4">
              <p className="text-sm text-navy">
                Out with <strong className="font-medium">{deliveryPerson ?? 'a delivery person'}</strong>
                {deliveryPersonPhone && <> · <a href={`tel:+91${deliveryPersonPhone}`} className="text-gold-ink hover:underline">{deliveryPersonPhone}</a></>}
              </p>
              {cashDueMinor > 0 && (
                <p className="flex items-center gap-2 rounded-btn bg-gold-soft px-3 py-2 text-sm text-navy">
                  <Banknote aria-hidden className="size-4 shrink-0 text-gold-ink" />Cash on delivery: collect <strong className="font-medium">{formatINRMinor(cashDueMinor)}</strong>
                </p>
              )}
              <label className="flex items-start gap-3 text-sm text-navy">
                <input type="checkbox" checked={confirmed} onChange={(event) => setConfirmed(event.target.checked)} className="mt-0.5 size-4 accent-navy" />
                {cashDueMinor > 0
                  ? `The delivery person confirmed this parcel was handed to the customer and ${formatINRMinor(cashDueMinor)} was collected in cash.`
                  : 'The delivery person confirmed this parcel was handed to the customer.'}
              </label>
              <label className="block text-xs text-muted">Received by (optional)
                <input value={received} onChange={(event) => setReceived(event.target.value)} maxLength={80} placeholder="e.g. customer, family member, guard" className={cn(inputClass, 'mt-1 sm:max-w-sm')} />
              </label>
              <button type="submit" disabled={pending || !confirmed} className={primaryButton}>
                {pending ? <Loader2 aria-hidden className="size-4 animate-spin" /> : <Check aria-hidden className="size-4" />}Mark delivered
              </button>
            </form>
          )}

          {status === 'delivered' && (
            <p className="rounded-btn bg-navy-soft px-4 py-3 text-sm text-navy">
              Delivered{deliveryPerson && <> by {deliveryPerson}</>}{receivedBy && <>, received by {receivedBy}</>}.{cashCollected && ' Cash collected.'}
            </p>
          )}

          {previous && (
            <button type="button" disabled={pending} onClick={() => move(previous)}
              className="inline-flex min-h-11 cursor-pointer items-center gap-2 px-1 text-sm text-muted underline-offset-4 hover:text-navy hover:underline disabled:opacity-60">
              <RotateCcw aria-hidden className="size-3.5" /> Back to {FULFILMENT_ADMIN_LABEL[previous].toLowerCase()}
            </button>
          )}
        </div>
      )}
      <Message result={result} />
    </section>
  )
}

/** The date the customer sees, and marking or clearing a delay with a revised date. */
export function DeliveryDatePanel({
  orderNumber, delivered, expectedOn, revisedOn, delayReason,
}: {
  orderNumber: string
  delivered: boolean
  expectedOn: string | null
  revisedOn: string | null
  delayReason: string | null
}) {
  const today = indiaToday()
  const { pending, result, run } = useAdminAction()
  const [expected, setExpected] = useState(expectedOn ?? '')
  const [revised, setRevised] = useState('')
  const [reason, setReason] = useState('')
  const [notify, setNotify] = useState(true)
  const overdue = !delivered && !revisedOn && expectedOn !== null && expectedOn < today

  return (
    <section aria-labelledby="dates-heading" className="rounded-card border border-line bg-surface p-6">
      <h2 id="dates-heading" className="flex items-center gap-2 font-display text-2xl text-navy"><CalendarClock aria-hidden className="size-5 text-gold-ink" />Delivery date</h2>
      <dl className="mt-3 space-y-1.5 text-sm">
        <div className="flex justify-between gap-4"><dt className="text-muted">Expected</dt><dd className={cn('text-navy', revisedOn && 'text-muted line-through')}>{expectedOn ? formatDeliveryDate(expectedOn) : 'Not set'}</dd></div>
        {revisedOn && <div className="flex justify-between gap-4"><dt className="text-crimson">Delayed to</dt><dd className="font-medium text-crimson">{formatDeliveryDate(revisedOn)}</dd></div>}
        {revisedOn && delayReason && <p className="text-xs text-muted">Reason: {delayReason}</p>}
      </dl>
      {overdue && <p role="alert" className="mt-3 rounded-btn bg-crimson/5 px-3 py-2 text-sm text-crimson">Past the expected date. Mark it delayed so the customer sees a new date.</p>}

      {!delivered && (
        <div className="mt-5 space-y-5 border-t border-line pt-5">
          {!revisedOn && (
            <form onSubmit={(event) => { event.preventDefault(); run(() => setExpectedDateAction({ orderNumber, date: expected })) }} className="flex flex-wrap items-end gap-2">
              <label className="min-w-0 flex-1 text-xs text-muted">{expectedOn ? 'Change expected date' : 'Set expected date'}
                <input type="date" value={expected} min={today} onChange={(event) => setExpected(event.target.value)} required className={cn(inputClass, 'mt-1')} />
              </label>
              <button type="submit" disabled={pending || !expected || expected === expectedOn} className={smallButton}>Save</button>
            </form>
          )}

          <form onSubmit={(event) => { event.preventDefault(); run(() => markDelayedAction({ orderNumber, date: revised, reason, notify }), () => { setRevised(''); setReason('') }) }} className="space-y-2">
            <p className="text-xs font-medium uppercase tracking-[0.16em] text-navy">{revisedOn ? 'Change the revised date' : 'Mark delayed'}</p>
            <label className="block text-xs text-muted">New delivery date
              <input type="date" value={revised} min={today} onChange={(event) => setRevised(event.target.value)} required className={cn(inputClass, 'mt-1')} />
            </label>
            <label className="block text-xs text-muted">Reason (staff only, optional)
              <input value={reason} onChange={(event) => setReason(event.target.value)} maxLength={300} className={cn(inputClass, 'mt-1')} />
            </label>
            <label className="flex items-center gap-2 text-sm text-navy">
              <input type="checkbox" checked={notify} onChange={(event) => setNotify(event.target.checked)} className="size-4 accent-navy" />
              Email the customer the new date
            </label>
            <div className="flex flex-wrap gap-2">
              <button type="submit" disabled={pending || !revised} className={smallButton}>{pending && <Loader2 aria-hidden className="size-3.5 animate-spin" />}{revisedOn ? 'Update delay' : 'Mark delayed'}</button>
              {revisedOn && (
                <button type="button" disabled={pending} onClick={() => run(() => clearDelayAction({ orderNumber }))} className="inline-flex h-10 cursor-pointer items-center px-2 text-sm text-muted underline-offset-4 hover:text-navy hover:underline">
                  Remove delay
                </button>
              )}
            </div>
          </form>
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
      <p className="mt-1 text-xs text-muted">Only staff see this. It is printed on the delivery slip.</p>
      <label htmlFor="staff-note" className="sr-only">Staff note</label>
      <textarea id="staff-note" value={value} onChange={(event) => setValue(event.target.value)} rows={3} maxLength={2000}
        className="mt-3 w-full resize-y rounded-btn border border-line bg-white px-3.5 py-2.5 text-sm text-navy outline-none focus:border-gold" />
      <button type="button" disabled={pending || value === note} onClick={() => run(() => saveStaffNoteAction({ orderNumber, note: value }))} className={cn(smallButton, 'mt-3')}>
        {pending && <Loader2 aria-hidden className="size-3.5 animate-spin" />}Save note
      </button>
      <Message result={result} />
    </section>
  )
}

/** Cancels a COD order the customer refused or that cannot be delivered, returning its stock. */
export function CancelCodOrder({ orderNumber }: { orderNumber: string }) {
  const { pending, result, run } = useAdminAction()
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState('')
  return (
    <section aria-labelledby="cancel-heading" className="rounded-card border border-line bg-surface p-6">
      <h2 id="cancel-heading" className="font-display text-2xl text-navy">Cancel order</h2>
      <p className="mt-1 text-xs text-muted">For a cash on delivery order the customer refused or that cannot be delivered. Its stock goes back on sale.</p>
      {!open ? (
        <button type="button" onClick={() => setOpen(true)} className={cn(smallButton, 'mt-3 border-crimson text-crimson hover:bg-crimson')}>
          <Ban aria-hidden className="size-3.5" />Cancel order
        </button>
      ) : (
        <form onSubmit={(event) => { event.preventDefault(); run(() => cancelCodOrderAction({ orderNumber, reason })) }} className="mt-3 space-y-3">
          <label className="block text-xs text-muted">Reason (staff only, optional)
            <input value={reason} onChange={(event) => setReason(event.target.value)} maxLength={300} placeholder="e.g. customer refused at the door" className={cn(inputClass, 'mt-1')} />
          </label>
          <div className="flex flex-wrap gap-2">
            <button type="submit" disabled={pending} className={cn(smallButton, 'border-crimson text-crimson hover:bg-crimson')}>
              {pending && <Loader2 aria-hidden className="size-3.5 animate-spin" />}Confirm cancellation
            </button>
            <button type="button" disabled={pending} onClick={() => setOpen(false)} className="inline-flex h-10 cursor-pointer items-center px-2 text-sm text-muted underline-offset-4 hover:text-navy hover:underline">
              Keep order
            </button>
          </div>
        </form>
      )}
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
