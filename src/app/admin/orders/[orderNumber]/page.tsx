import type { Metadata } from 'next'
import { AlertTriangle, ArrowLeft, ExternalLink, Mail, Phone, Printer, ReceiptText } from 'lucide-react'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'

import { DelayBadge, FulfilmentBadge, PaymentBadge, formatAdminDate } from '@/features/admin/components/badges'
import { CancelCodOrder, DeliveryDatePanel, FulfilmentPanel, ResolveReview, StaffNote } from '@/features/admin/components/order-actions'
import { requireAdmin } from '@/features/admin/server/auth'
import { getAdminOrder, listDeliveryPeople, type AdminOrderDetails } from '@/features/admin/server/orders'
import { FULFILMENT_ADMIN_LABEL, deliveryOutlook, formatDeliveryDate, gstLabel, includedGst, isFulfilmentStatus } from '@/features/orders/model'
import { OfferRows } from '@/features/promotions/components/coupon'
import { formatINRMinor, formatINRPaise } from '@/lib/utils/format'

export const metadata: Metadata = { title: 'Order' }

export default function AdminOrderPage({ params }: PageProps<'/admin/orders/[orderNumber]'>) {
  return (
    <Suspense fallback={<p role="status" className="py-16 text-center text-muted">Loading order…</p>}>
      <OrderContent params={params} />
    </Suspense>
  )
}

function describeEvent(event: AdminOrderDetails['events'][number]) {
  const detail = event.detail
  switch (event.kind) {
    case 'fulfilment': {
      // Orders from before own delivery used "unfulfilled" and "shipped".
      const legacy: Record<string, string> = { unfulfilled: 'New', shipped: 'Shipped' }
      const to = isFulfilmentStatus(detail.to) ? FULFILMENT_ADMIN_LABEL[detail.to] : legacy[String(detail.to)] ?? 'updated'
      const text = (key: string) => (typeof detail[key] === 'string' && detail[key] ? String(detail[key]) : '')
      const extra = text('deliveryPerson') ? ` · with ${text('deliveryPerson')}${text('deliveryPersonPhone') ? ` (${text('deliveryPersonPhone')})` : ''}`
        : text('receivedBy') ? ` · received by ${text('receivedBy')}`
          : text('trackingNumber') ? ` · ${text('courier') ? `${text('courier')} ` : ''}${text('trackingNumber')}` : ''
      return `Marked ${to.toLowerCase()}${extra}`
    }
    case 'expected-date': return typeof detail.to === 'string' ? `Set the expected date to ${formatDeliveryDate(detail.to)}` : 'Set the expected date'
    case 'delayed': return `Marked delayed to ${typeof detail.date === 'string' ? formatDeliveryDate(detail.date) : 'a new date'}${typeof detail.reason === 'string' ? ` · ${detail.reason}` : ''}`
    case 'delay-cleared': return 'Removed the delay'
    case 'slip-printed': return 'Printed the delivery slip'
    case 'note': return detail.note ? 'Updated the staff note' : 'Cleared the staff note'
    case 'review-resolved': return 'Marked the payment as reviewed'
    case 'cod-cancelled': return `Cancelled the cash on delivery order${typeof detail.reason === 'string' ? ` · ${detail.reason}` : ''}`
    default: return event.kind
  }
}

async function OrderContent({ params }: Pick<PageProps<'/admin/orders/[orderNumber]'>, 'params'>) {
  await requireAdmin('Order details')
  const { orderNumber } = await params
  const [order, people] = await Promise.all([getAdminOrder(orderNumber), listDeliveryPeople()])
  if (!order) notFound()
  const paid = order.status === 'paid'
  const cod = order.paymentMethod === 'cod'
  const cashDueMinor = paid && cod && !order.cashCollectedAt ? order.totalMinor : 0
  const outlook = deliveryOutlook({ fulfilment: order.fulfilment, expectedOn: order.expectedOn, revisedOn: order.revisedOn })
  const address = order.address
  const itemDiscountMinor = order.offers.filter((offer) => offer.type !== 'free_shipping').reduce((total, offer) => total + offer.amountMinor, 0)
  const taxes = includedGst(order.items.map((item) => ({ amountMinor: item.lineTotalMinor, ratePercent: item.gstRatePercent })), itemDiscountMinor)
  const copyableAddress = [order.fullName, address.addressLine1, address.addressLine2, `${address.city}, ${address.state} ${address.postalCode}`, address.country, order.phone].filter(Boolean).join('\n')

  return (
    <>
      <Link href="/admin/orders" className="inline-flex min-h-11 items-center gap-2 text-sm text-gold-ink"><ArrowLeft aria-hidden className="size-4" /> All orders</Link>
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <h1 className="font-mono text-3xl font-medium text-navy sm:text-4xl">{order.orderNumber}</h1>
        <PaymentBadge status={order.status} paymentMethod={order.paymentMethod} cashCollected={Boolean(order.cashCollectedAt)} />
        <FulfilmentBadge status={order.fulfilment} paid={paid} />
        {paid && <DelayBadge outlook={outlook} />}
        <a href={`/admin/orders/${order.orderNumber}/receipt`} target="_blank" rel="noreferrer"
          className="ml-auto inline-flex h-11 items-center gap-2 rounded-btn border border-navy px-4 text-xs font-medium uppercase tracking-[0.16em] text-navy transition-colors hover:bg-navy hover:text-white">
          <ReceiptText aria-hidden className="size-4" />Receipt
        </a>
        {paid && (
          <a href={`/admin/orders/${order.orderNumber}/print`} target="_blank" rel="noreferrer"
            className="inline-flex h-11 items-center gap-2 rounded-btn border border-navy px-4 text-xs font-medium uppercase tracking-[0.16em] text-navy transition-colors hover:bg-navy hover:text-white">
            <Printer aria-hidden className="size-4" />Print slip
          </a>
        )}
      </div>
      <p className="mt-2 text-sm text-muted">
        Placed {formatAdminDate(order.createdAt)}{order.paidAt && !cod && <> · paid {formatAdminDate(order.paidAt)}</>}{order.cashCollectedAt && <> · cash collected {formatAdminDate(order.cashCollectedAt)}</>} · {order.signedIn ? 'signed-in customer' : 'guest checkout'}
        {paid && <> · {order.slipPrintedAt ? `slip printed ${formatAdminDate(order.slipPrintedAt)}` : 'slip not printed'}</>}
      </p>

      {order.needsReview && (
        <div role="alert" className="mt-6 flex flex-wrap items-start justify-between gap-4 rounded-card bg-crimson px-5 py-4 text-white">
          <div className="flex gap-3">
            <AlertTriangle aria-hidden className="mt-0.5 size-5 shrink-0" />
            <div>
              <p className="font-medium">This payment needs checking before you ship</p>
              <p className="mt-1 text-sm text-white/85">{order.reviewReason ?? 'Check the payment in the Razorpay dashboard.'}</p>
            </div>
          </div>
          <ResolveReview orderNumber={order.orderNumber} />
        </div>
      )}

      <div className="mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="space-y-6">
          <FulfilmentPanel
            key={order.fulfilment}
            orderNumber={order.orderNumber}
            status={order.fulfilment}
            paid={paid}
            cashDueMinor={cashDueMinor}
            cashCollected={Boolean(order.cashCollectedAt)}
            deliveryPerson={order.deliveryPerson}
            deliveryPersonPhone={order.deliveryPersonPhone}
            receivedBy={order.receivedBy}
            people={people}
          />

          <section aria-labelledby="items-heading" className="rounded-card border border-line bg-surface p-6">
            <h2 id="items-heading" className="font-display text-3xl text-navy">Items to pack</h2>
            <ul className="mt-4 divide-y divide-line border-y border-line">
              {order.items.map((item) => (
                <li key={item.sku} className="flex items-center justify-between gap-4 py-3.5 text-sm">
                  <span className="size-14 shrink-0 overflow-hidden rounded-lg border border-line bg-white">
                    {/* eslint-disable-next-line @next/next/no-img-element -- Sanity CDN thumbnail saved with the order. */}
                    {item.imageUrl?.startsWith('https://cdn.sanity.io/images/') && <img src={`${item.imageUrl.split('?')[0]}?w=112&h=112&fit=crop&auto=format`} alt="" width={56} height={56} className="size-full object-cover" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-navy"><span className="mr-2 inline-grid min-w-8 place-items-center rounded-full bg-navy px-2 py-0.5 text-xs font-medium text-white">{item.quantity}×</span>{item.productName}</span>
                    <span className="mt-1 block text-xs text-muted">{item.variantLabel} · <span className="font-mono">{item.sku}</span></span>
                  </span>
                  <span className="shrink-0 text-navy">{formatINRMinor(item.lineTotalMinor)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-4 space-y-1.5 text-sm">
              <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd className="text-navy">{formatINRMinor(order.subtotalMinor)}</dd></div>
              <OfferRows deductions={order.offers} />
              <div className="flex justify-between"><dt className="text-muted">Delivery</dt><dd className="text-navy">{order.shippingMinor ? formatINRMinor(order.shippingMinor) : 'Free'}</dd></div>
              {taxes.map((row) => (
                <div key={row.ratePercent} className="flex justify-between"><dt className="text-muted">Tax ({gstLabel(row.ratePercent, order.address.state)}, included)</dt><dd className="text-navy">{formatINRPaise(row.taxMinor)}</dd></div>
              ))}
              <div className="flex justify-between border-t border-line pt-2 text-base"><dt className="text-navy">Total</dt><dd className="font-display text-2xl text-navy">{formatINRMinor(order.totalMinor)}</dd></div>
            </dl>
          </section>

          <section aria-labelledby="history-heading" className="rounded-card border border-line bg-surface p-6">
            <h2 id="history-heading" className="font-display text-2xl text-navy">History</h2>
            <ol className="mt-4 space-y-3 border-l border-line pl-5 text-sm">
              {order.events.map((event, i) => (
                <li key={i} className="relative">
                  <span aria-hidden className="absolute -left-[1.4rem] top-1.5 size-2 rounded-full bg-gold" />
                  <span className="text-navy">{describeEvent(event)}</span>
                  <span className="block text-xs text-muted">{formatAdminDate(event.createdAt)}{event.actorEmail && ` · ${event.actorEmail}`}</span>
                </li>
              ))}
              {order.cashCollectedAt && <li className="relative"><span aria-hidden className="absolute -left-[1.4rem] top-1.5 size-2 rounded-full bg-navy" /><span className="text-navy">Cash collected on delivery</span><span className="block text-xs text-muted">{formatAdminDate(order.cashCollectedAt)}</span></li>}
              {order.paidAt && <li className="relative"><span aria-hidden className="absolute -left-[1.4rem] top-1.5 size-2 rounded-full bg-navy" /><span className="text-navy">{cod ? 'Confirmed as cash on delivery' : 'Payment received'}</span><span className="block text-xs text-muted">{formatAdminDate(order.paidAt)}</span></li>}
              <li className="relative"><span aria-hidden className="absolute -left-[1.4rem] top-1.5 size-2 rounded-full bg-line" /><span className="text-navy">Order placed</span><span className="block text-xs text-muted">{formatAdminDate(order.createdAt)}</span></li>
            </ol>
          </section>
        </div>

        <aside className="space-y-6 lg:sticky lg:top-24">
          <section aria-labelledby="customer-heading" className="rounded-card border border-line bg-surface p-6">
            <h2 id="customer-heading" className="font-display text-2xl text-navy">Ship to</h2>
            <address className="mt-3 whitespace-pre-line text-sm not-italic leading-relaxed text-navy">{copyableAddress}</address>
            {order.deliveryNote && <p className="mt-3 rounded-btn bg-gold-soft/60 px-3 py-2 text-sm text-navy"><span className="font-medium">Customer note:</span> {order.deliveryNote}</p>}
            <div className="mt-4 flex flex-col gap-1 border-t border-line pt-4 text-sm">
              <a href={`tel:${order.phone}`} className="inline-flex min-h-10 items-center gap-2 text-gold-ink hover:underline"><Phone aria-hidden className="size-4" />{order.phone}</a>
              <a href={`mailto:${order.email}?subject=${encodeURIComponent(`Your order ${order.orderNumber}`)}`} className="inline-flex min-h-10 items-center gap-2 break-all text-gold-ink hover:underline"><Mail aria-hidden className="size-4 shrink-0" />{order.email}</a>
            </div>
          </section>

          {order.trackingNumber && (
            <section aria-labelledby="tracking-heading" className="rounded-card border border-line bg-surface p-6 text-sm">
              <h2 id="tracking-heading" className="font-display text-2xl text-navy">Tracking</h2>
              <p className="mt-2 text-navy">{order.courier && <>{order.courier} · </>}<span className="font-mono">{order.trackingNumber}</span></p>
              {order.trackingUrl && <a href={order.trackingUrl} target="_blank" rel="noreferrer" className="mt-2 inline-flex min-h-10 items-center gap-1.5 text-gold-ink hover:underline">Open tracking <ExternalLink aria-hidden className="size-3.5" /></a>}
            </section>
          )}

          {paid && (
            <DeliveryDatePanel
              key={`${order.expectedOn}-${order.revisedOn}`}
              orderNumber={order.orderNumber}
              delivered={order.fulfilment === 'delivered'}
              expectedOn={order.expectedOn}
              revisedOn={order.revisedOn}
              delayReason={order.delayReason}
            />
          )}

          <StaffNote key={order.staffNote ?? ''} orderNumber={order.orderNumber} note={order.staffNote ?? ''} />

          {paid && cod && order.fulfilment !== 'delivered' && <CancelCodOrder orderNumber={order.orderNumber} />}

          <section aria-labelledby="payment-heading" className="rounded-card border border-line bg-surface p-6 text-sm">
            <h2 id="payment-heading" className="font-display text-2xl text-navy">Payment</h2>
            {cod ? (
              <p className="mt-3 text-navy">
                Cash on delivery · {formatINRMinor(order.totalMinor)}
                <span className="block text-xs text-muted">{order.cashCollectedAt ? `Collected ${formatAdminDate(order.cashCollectedAt)}` : order.status === 'cancelled' ? 'Cancelled, nothing to collect' : 'To collect at the door'}</span>
              </p>
            ) : (
              <dl className="mt-3 space-y-2">
                <div><dt className="text-xs text-muted">Razorpay payment</dt><dd className="break-all font-mono text-navy">{order.razorpayPaymentId ?? '—'}</dd></div>
                <div><dt className="text-xs text-muted">Razorpay order</dt><dd className="break-all font-mono text-navy">{order.razorpayOrderId ?? '—'}</dd></div>
              </dl>
            )}
            {order.razorpayPaymentId && (
              <a href={`https://dashboard.razorpay.com/app/payments/${order.razorpayPaymentId}`} target="_blank" rel="noreferrer" className="mt-3 inline-flex min-h-10 items-center gap-1.5 text-gold-ink hover:underline">Open in Razorpay <ExternalLink aria-hidden className="size-3.5" /></a>
            )}
          </section>
        </aside>
      </div>
    </>
  )
}
