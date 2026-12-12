import { AlertTriangle, CalendarDays, Check, ExternalLink, Phone } from 'lucide-react'

import { cn } from '@/lib/utils/format'

import { FULFILMENT_LABEL, FULFILMENT_STEPS, deliveryOutlook, formatDeliveryDate, type FulfilmentStatus } from '../model'
import type { OrderDelivery, OrderDetails } from '../server/queries'

const date = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' })

/** Customer-facing progress for a paid order: Ordered, Packing, Packed, Out for delivery, Delivered. */
export function OrderTracker({
  status, delivery, shipment,
}: {
  status: FulfilmentStatus
  delivery: OrderDelivery
  shipment: OrderDetails['shipment']
}) {
  const current = FULFILMENT_STEPS.indexOf(status)
  const outlook = deliveryOutlook({ fulfilment: status, expectedOn: delivery.expectedOn, revisedOn: delivery.revisedOn })
  return (
    <section aria-label="Delivery progress" className="border-b border-line py-6">
      {outlook.kind === 'delayed' && (
        <p role="status" className="mb-6 flex items-start gap-3 rounded-btn border border-crimson/30 bg-crimson/5 px-4 py-3 text-sm text-crimson">
          <AlertTriangle aria-hidden className="mt-0.5 size-4 shrink-0" />
          <span><strong className="font-medium">Delivery delayed.</strong> Your order is now expected on <strong className="font-medium">{formatDeliveryDate(outlook.date)}</strong>. Sorry for the wait.</span>
        </p>
      )}
      <ol className="grid grid-cols-5">
        {FULFILMENT_STEPS.map((step, i) => {
          const done = i <= current
          const active = i === current
          return (
            <li key={step} className="relative flex flex-col items-center text-center">
              {i > 0 && <span aria-hidden className={cn('absolute right-1/2 top-4 h-px w-full', i <= current ? 'bg-gold' : 'bg-line')} />}
              <span className={cn('relative grid size-8 place-items-center rounded-full border text-xs', done && !active ? 'border-gold bg-gold text-navy-ink' : active ? 'border-gold bg-gold text-navy-ink ring-4 ring-gold-soft' : 'border-line bg-surface text-muted')}>
                {done ? <Check aria-hidden className="size-4" /> : i + 1}
              </span>
              <span className={cn('mt-2 px-0.5 text-[0.7rem] leading-tight sm:text-xs', active ? 'font-medium text-navy' : done ? 'text-navy' : 'text-muted')}>
                {FULFILMENT_LABEL[step]}{active && <span className="sr-only"> (current step)</span>}
              </span>
            </li>
          )
        })}
      </ol>

      <div className="mt-5 flex flex-col items-center gap-2 text-center text-sm text-navy">
        {outlook.kind === 'delivered' && <p>Delivered{delivery.deliveredAt ? ` on ${date.format(delivery.deliveredAt)}` : ''}. Thank you for shopping with us.</p>}
        {(outlook.kind === 'expected' || outlook.kind === 'overdue') && (
          <p className="inline-flex items-center gap-2"><CalendarDays aria-hidden className="size-4 text-gold-ink" />Expected delivery: <strong className="font-medium">{formatDeliveryDate(outlook.date)}</strong></p>
        )}
        {status === 'out_for_delivery' && delivery.deliveryPerson && (
          <p>
            With {delivery.deliveryPerson}
            {delivery.deliveryPersonPhone && (
              <a href={`tel:+91${delivery.deliveryPersonPhone}`} className="ml-2 inline-flex min-h-11 items-center gap-1 text-gold-ink underline underline-offset-4">
                <Phone aria-hidden className="size-3.5" />{delivery.deliveryPersonPhone}
              </a>
            )}
          </p>
        )}
        {/* Orders sent by courier before own delivery keep their tracking link. */}
        {shipment.trackingNumber && (
          <p>
            {shipment.courier && <>{shipment.courier} · </>}Tracking <span className="font-mono">{shipment.trackingNumber}</span>
            {shipment.trackingUrl && (
              <a href={shipment.trackingUrl} target="_blank" rel="noreferrer" className="ml-2 inline-flex min-h-11 items-center gap-1 text-gold-ink underline underline-offset-4">
                Track parcel <ExternalLink aria-hidden className="size-3.5" />
              </a>
            )}
          </p>
        )}
      </div>
    </section>
  )
}
