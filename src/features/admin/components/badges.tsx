import { FULFILMENT_ADMIN_LABEL, ORDER_STATUS_LABEL, type FulfilmentStatus, type OrderStatus } from '@/features/orders/model'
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
  unfulfilled: 'border-crimson/25 bg-crimson/5 text-crimson',
  packed: 'border-gold/40 bg-gold-soft text-gold-ink',
  shipped: 'border-navy/20 bg-navy-soft text-navy',
  delivered: 'border-navy bg-navy text-white',
}

export function PaymentBadge({ status }: { status: OrderStatus }) {
  return <span className={cn(pill, paymentTone[status])}>{ORDER_STATUS_LABEL[status]}</span>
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

export function ReviewBadge() {
  return <span className={cn(pill, 'border-crimson/30 bg-crimson text-white')}>Needs review</span>
}

const dateTime = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' })
export const formatAdminDate = (date: Date) => dateTime.format(date)
