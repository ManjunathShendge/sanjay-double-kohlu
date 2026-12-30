import { FULFILMENT_ADMIN_LABEL, formatDeliveryDate, paymentLabel, type DeliveryOutlook, type FulfilmentStatus, type OrderStatus, type PaymentMethod } from '@/features/orders/model'
import type { PromotionState } from '@/features/promotions/model'
import { cn } from '@/lib/utils/format'

const pill = 'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-medium'

const paymentTone: Record<OrderStatus, string> = {
  paid: 'border-navy/20 bg-navy-soft text-navy',
  pending_payment: 'border-gold/40 bg-gold-soft text-gold-ink',
  cancelled: 'border-line bg-parchment text-muted',
  expired: 'border-line bg-parchment text-muted',
}

const fulfilmentTone: Record<FulfilmentStatus, string> = {
  ordered: 'border-crimson/25 bg-crimson/5 text-crimson',
  packing: 'border-gold/40 bg-gold-soft text-gold-ink',
  packed: 'border-gold/40 bg-gold-soft text-gold-ink',
  out_for_delivery: 'border-navy/20 bg-navy-soft text-navy',
  delivered: 'border-navy bg-navy text-white',
}

export function PaymentBadge({ status, paymentMethod = 'online', cashCollected = false }: { status: OrderStatus; paymentMethod?: PaymentMethod; cashCollected?: boolean }) {
  // Cash still to collect stands out from orders already paid.
  const tone = status === 'paid' && paymentMethod === 'cod' && !cashCollected ? 'border-gold/40 bg-gold-soft text-gold-ink' : paymentTone[status]
  return <span className={cn(pill, tone)}>{paymentLabel({ status, paymentMethod, cashCollected })}</span>
}

export function FulfilmentBadge({ status, paid }: { status: FulfilmentStatus; paid: boolean }) {
  if (!paid) return <span className="text-xs text-muted">—</span>
  return (
    <span className={cn(pill, fulfilmentTone[status])}>
      <span aria-hidden className="size-1.5 rounded-full bg-current" />
      {FULFILMENT_ADMIN_LABEL[status]}
    </span>
  )
}

const promotionTone: Record<PromotionState, string> = {
  live: 'border-navy bg-navy text-white',
  scheduled: 'border-gold/40 bg-gold-soft text-gold-ink',
  draft: 'border-navy/20 bg-navy-soft text-navy',
  paused: 'border-crimson/25 bg-crimson/5 text-crimson',
  expired: 'border-line bg-parchment text-muted',
  archived: 'border-line bg-parchment text-muted',
}

export function PromotionBadge({ state }: { state: PromotionState }) {
  return <span className={cn(pill, 'capitalize', promotionTone[state])}>{state}</span>
}

/** Delayed (with the revised date) or overdue, for orders not yet delivered. */
export function DelayBadge({ outlook }: { outlook: DeliveryOutlook }) {
  if (outlook.kind === 'delayed') return <span className={cn(pill, 'border-crimson/30 bg-crimson/5 text-crimson')}>Delayed · {formatDeliveryDate(outlook.date)}</span>
  if (outlook.kind === 'overdue') return <span className={cn(pill, 'border-crimson/30 bg-crimson text-white')}>Overdue · was {formatDeliveryDate(outlook.date)}</span>
  return null
}

export function ReviewBadge() {
  return <span className={cn(pill, 'border-crimson/30 bg-crimson text-white')}>Needs review</span>
}

const dateTime = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' })
export const formatAdminDate = (date: Date) => dateTime.format(date)
