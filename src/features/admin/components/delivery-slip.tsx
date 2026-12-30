import { FULFILMENT_ADMIN_LABEL, formatDeliveryDate } from '@/features/orders/model'
import { brand } from '@/lib/config/brand'
import { formatINRMinor } from '@/lib/utils/format'

import type { PrintableOrder } from '../server/orders'
import { formatAdminDate } from './badges'

/**
 * One order on one printed page: what to pack, where it goes, and the handover record
 * the delivery person brings back, with the cash to collect for a COD order.
 */
export function DeliverySlip({ order, storePhone }: { order: PrintableOrder; storePhone: string | null }) {
  const a = order.address
  const due = order.revisedOn ?? order.expectedOn
  const units = order.items.reduce((sum, item) => sum + item.quantity, 0)
  return (
    <article className="mx-auto max-w-3xl break-after-page rounded-card border border-line bg-white p-8 text-navy print:max-w-none print:rounded-none print:border-0 print:p-0">
      <header className="flex items-start justify-between gap-6 border-b-2 border-navy pb-4">
        <div>
          <p className="font-display text-2xl leading-tight">{brand.name}</p>
          <p className="mt-1 text-xs uppercase tracking-[0.18em] text-muted">Delivery slip{storePhone && <> · Store {storePhone}</>}</p>
        </div>
        <div className="text-right">
          <p className="font-mono text-3xl font-semibold tracking-wide">{order.orderNumber}</p>
          <p className="mt-1 text-xs text-muted">{order.paidAt ? `${order.cashDueMinor ? 'Confirmed' : 'Paid'} ${formatAdminDate(order.paidAt)}` : null} · {FULFILMENT_ADMIN_LABEL[order.fulfilment]}</p>
        </div>
      </header>

      {order.cashDueMinor ? (
        <p className="mt-4 border-4 border-navy bg-gold-soft px-4 py-3 text-center text-lg font-bold uppercase tracking-[0.12em] print:bg-white">
          Cash on delivery · Collect {formatINRMinor(order.cashDueMinor)}
        </p>
      ) : (
        <p className="mt-4 border-2 border-navy px-4 py-2 text-center text-sm font-semibold uppercase tracking-[0.16em]">
          Prepaid · {formatINRMinor(order.totalMinor)} paid online · Do not collect money
        </p>
      )}

      <div className="mt-6 grid gap-6 sm:grid-cols-[minmax(0,1fr)_14rem] print:grid-cols-[minmax(0,1fr)_14rem]">
        <section>
          <h2 className="text-xs font-medium uppercase tracking-[0.18em] text-muted">Deliver to</h2>
          <p className="mt-2 text-xl font-semibold">{order.fullName}</p>
          <p className="mt-1 text-2xl font-semibold tracking-wide">{order.phone}</p>
          <address className="mt-2 text-base not-italic leading-relaxed">
            {a.addressLine1}<br />
            {a.addressLine2 && <>{a.addressLine2}<br /></>}
            {a.city}, {a.state} <strong className="text-lg">{a.postalCode}</strong>
          </address>
          {order.deliveryNote && <p className="mt-3 border-l-4 border-gold pl-3 text-sm"><strong>Customer note:</strong> {order.deliveryNote}</p>}
        </section>
        <section className="space-y-3 text-sm">
          <div>
            <h2 className="text-xs font-medium uppercase tracking-[0.18em] text-muted">Deliver by</h2>
            <p className="mt-1 text-lg font-semibold">{due ? formatDeliveryDate(due) : '—'}{order.revisedOn && <span className="ml-1 text-xs font-normal">(revised)</span>}</p>
          </div>
          <div>
            <h2 className="text-xs font-medium uppercase tracking-[0.18em] text-muted">Delivery person</h2>
            <p className="mt-1 min-h-7 border-b border-navy/40 text-base">{order.deliveryPerson ?? ''}{order.deliveryPersonPhone && <> · {order.deliveryPersonPhone}</>}</p>
          </div>
        </section>
      </div>

      <section className="mt-6">
        <h2 className="text-xs font-medium uppercase tracking-[0.18em] text-muted">Pack {units} {units === 1 ? 'item' : 'items'}</h2>
        <table className="mt-2 w-full border-collapse text-sm">
          <thead>
            <tr className="border-b-2 border-navy text-left text-xs uppercase tracking-[0.14em]">
              <th scope="col" className="w-10 py-2">✓</th>
              <th scope="col" className="w-14 py-2">Qty</th>
              <th scope="col" className="py-2">Product</th>
              <th scope="col" className="py-2 text-right">SKU</th>
            </tr>
          </thead>
          <tbody>
            {order.items.map((item) => (
              <tr key={item.sku} className="border-b border-line">
                <td className="py-2.5"><span aria-hidden className="inline-block size-4 border border-navy" /></td>
                <td className="py-2.5 text-lg font-semibold">{item.quantity}×</td>
                <td className="py-2.5"><span className="font-medium">{item.productName}</span> · {item.variantLabel}</td>
                <td className="py-2.5 text-right font-mono text-xs">{item.sku}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {order.staffNote && <p className="mt-4 bg-parchment px-3 py-2 text-sm print:border print:border-navy/30 print:bg-white"><strong>Staff note:</strong> {order.staffNote}</p>}

      <section className="mt-8 grid grid-cols-3 gap-6 text-xs">
        {['Received by (name)', 'Signature', 'Date & time'].map((label) => (
          <div key={label}>
            <div className="h-10 border-b border-navy" />
            <p className="mt-1.5 uppercase tracking-[0.14em] text-muted">{label}</p>
          </div>
        ))}
      </section>
      <p className="mt-4 text-xs text-muted">Hand this slip back to the store after delivery. The order is marked delivered once you confirm.</p>
    </article>
  )
}
