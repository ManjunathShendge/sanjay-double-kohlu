import { Check, ExternalLink } from 'lucide-react'

import { cn } from '@/lib/utils/format'

import { FULFILMENT_LABEL, FULFILMENT_STEPS, type FulfilmentStatus } from '../model'

const date = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' })

/** Customer-facing progress for a paid order: preparing, packed, shipped, delivered. */
export function OrderTracker({
  status, shipment,
}: {
  status: FulfilmentStatus
  shipment: { courier: string | null; trackingNumber: string | null; trackingUrl: string | null; shippedAt: Date | null; deliveredAt: Date | null }
}) {
  const current = FULFILMENT_STEPS.indexOf(status)
  return (
    <section aria-label="Delivery progress" className="border-b border-line py-6">
      <ol className="grid grid-cols-4">
        {FULFILMENT_STEPS.map((step, i) => {
          const done = i < current || (i === current && step === 'delivered')
          const active = i === current
          return (
            <li key={step} className="relative flex flex-col items-center text-center">
              {i > 0 && <span aria-hidden className={cn('absolute right-1/2 top-4 h-px w-full', i <= current ? 'bg-gold' : 'bg-line')} />}
              <span className={cn('relative grid size-8 place-items-center rounded-full border text-xs', done ? 'border-gold bg-gold text-navy-ink' : active ? 'border-gold bg-surface text-gold-ink ring-4 ring-gold-soft' : 'border-line bg-surface text-muted')}>
                {done ? <Check aria-hidden className="size-4" /> : i + 1}
              </span>
              <span className={cn('mt-2 text-xs', active ? 'font-medium text-navy' : 'text-muted')}>
                {FULFILMENT_LABEL[step]}{active && <span className="sr-only"> (current step)</span>}
              </span>
            </li>
          )
        })}
      </ol>
      {shipment.trackingNumber && (status === 'shipped' || status === 'delivered') && (
        <p className="mt-5 text-center text-sm text-navy">
          {status === 'delivered' && shipment.deliveredAt ? `Delivered ${date.format(shipment.deliveredAt)}. ` : shipment.shippedAt ? `Shipped ${date.format(shipment.shippedAt)}. ` : ''}
          {shipment.courier && <>{shipment.courier} · </>}Tracking <span className="font-mono">{shipment.trackingNumber}</span>
          {shipment.trackingUrl && (
            <a href={shipment.trackingUrl} target="_blank" rel="noreferrer" className="ml-2 inline-flex min-h-11 items-center gap-1 text-gold-ink underline underline-offset-4">
              Track parcel <ExternalLink aria-hidden className="size-3.5" />
            </a>
          )}
        </p>
      )}
    </section>
  )
}
