import type { Metadata } from 'next'
import { ChevronRight, Printer, Search } from 'lucide-react'
import Link from 'next/link'
import { Suspense } from 'react'

import { DelayBadge, FulfilmentBadge, PaymentBadge, ReviewBadge, formatAdminDate } from '@/features/admin/components/badges'
import { requireAdmin } from '@/features/admin/server/auth'
import { PRINTABLE_VIEWS, getOrderSummary, listAdminOrders, orderView, type OrderView } from '@/features/admin/server/orders'
import { deliveryOutlook, formatDeliveryDate } from '@/features/orders/model'
import { formatINRMinor, cn } from '@/lib/utils/format'

export const metadata: Metadata = { title: 'Orders' }

const tabs: Array<{ view: OrderView; label: string; urgent?: boolean }> = [
  { view: 'new', label: 'New', urgent: true },
  { view: 'packing', label: 'Packing' },
  { view: 'packed', label: 'Packed' },
  { view: 'out-for-delivery', label: 'Out for delivery' },
  { view: 'delayed', label: 'Delayed', urgent: true },
  { view: 'delivered', label: 'Delivered' },
  { view: 'review', label: 'Needs review', urgent: true },
  { view: 'unpaid', label: 'Awaiting payment' },
  { view: 'all', label: 'All orders' },
]

const empty: Record<OrderView, string> = {
  new: 'No new orders. Paid orders appear here, ready to print and pack.',
  packing: 'Nothing is being packed right now.',
  packed: 'No packed orders are waiting to go out.',
  'out-for-delivery': 'No orders are out for delivery.',
  delayed: 'No orders are delayed or past their delivery date.',
  delivered: 'No delivered orders yet.',
  review: 'No payments need checking.',
  unpaid: 'No checkouts are waiting for payment.',
  all: 'No orders yet.',
}

export default function AdminOrdersPage({ searchParams }: PageProps<'/admin/orders'>) {
  return (
    <Suspense fallback={<p role="status" className="py-16 text-center text-muted">Loading orders…</p>}>
      <Orders searchParams={searchParams} />
    </Suspense>
  )
}

async function Orders({ searchParams }: Pick<PageProps<'/admin/orders'>, 'searchParams'>) {
  await requireAdmin('Orders')
  const params = await searchParams
  const view = orderView(params.view)
  const query = typeof params.q === 'string' ? params.q : ''
  const page = Math.max(1, Number.parseInt(typeof params.page === 'string' ? params.page : '1', 10) || 1)
  const [{ counts, sales }, { orders, hasMore }] = await Promise.all([getOrderSummary(), listAdminOrders({ view, query, page })])
  const link = (next: Partial<{ view: OrderView; q: string; page: number }>) => {
    const search = new URLSearchParams()
    const nextView = next.view ?? view
    if (nextView !== 'new') search.set('view', nextView)
    const q = next.q ?? query
    if (q) search.set('q', q)
    if (next.page && next.page > 1) search.set('page', String(next.page))
    const text = search.toString()
    return text ? `/admin/orders?${text}` : '/admin/orders'
  }

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl text-navy sm:text-5xl">Orders</h1>
          <p className="mt-1.5 text-sm text-muted">Print, pack, deliver and track every order.</p>
        </div>
        <form action="/admin/orders" role="search" className="relative w-full max-w-sm">
          {view !== 'new' && <input type="hidden" name="view" value={view} />}
          <label htmlFor="order-search" className="sr-only">Search orders</label>
          <Search aria-hidden className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <input id="order-search" name="q" defaultValue={query} placeholder="Order no., name, email or phone" className="h-12 w-full rounded-full border border-line bg-surface pl-11 pr-4 text-sm text-navy outline-none focus:border-gold" />
        </form>
      </div>

      <dl className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: 'New orders', value: String(counts.new), tone: counts.new ? 'text-crimson' : 'text-navy' },
          { label: 'Delayed or overdue', value: String(counts.delayed), tone: counts.delayed ? 'text-crimson' : 'text-navy' },
          { label: `Today · ${sales.todayOrders} paid`, value: formatINRMinor(sales.todayMinor), tone: 'text-navy' },
          { label: `Last 7 days · ${sales.weekOrders} paid`, value: formatINRMinor(sales.weekMinor), tone: 'text-navy' },
        ].map((stat) => (
          <div key={stat.label} className="rounded-card border border-line bg-surface p-5">
            <dt className="text-xs uppercase tracking-[0.16em] text-muted">{stat.label}</dt>
            <dd className={cn('mt-2 font-display text-4xl', stat.tone)}>{stat.value}</dd>
          </div>
        ))}
      </dl>

      <nav aria-label="Order queues" className="no-scrollbar -mx-5 mt-8 flex gap-2 overflow-x-auto px-5 sm:mx-0 sm:flex-wrap sm:px-0">
        {tabs.map((tab) => {
          const active = tab.view === view
          const count = counts[tab.view]
          return (
            <Link key={tab.view} href={link({ view: tab.view, page: 1 })} aria-current={active ? 'page' : undefined}
              className={cn('inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border px-4 text-sm transition-colors', active ? 'border-navy bg-navy text-white' : 'border-line bg-surface text-navy hover:border-navy/50')}>
              {tab.label}
              <span className={cn('min-w-6 rounded-full px-1.5 text-center text-xs', active ? 'bg-white/15' : tab.urgent && count ? 'bg-crimson text-white' : 'bg-parchment text-muted')}>{count}</span>
            </Link>
          )
        })}
      </nav>

      {query && (
        <p className="mt-5 text-sm text-muted">Results for “{query}”. <Link href={link({ q: '', page: 1 })} className="text-gold-ink underline underline-offset-4">Clear search</Link></p>
      )}

      {!query && PRINTABLE_VIEWS.includes(view) && counts[view] > 0 && (
        <div className="mt-5 flex justify-end">
          <a href={`/admin/orders/print?view=${view}`} target="_blank" rel="noreferrer"
            className="inline-flex h-11 items-center gap-2 rounded-btn border border-navy px-4 text-xs font-medium uppercase tracking-[0.16em] text-navy transition-colors hover:bg-navy hover:text-white">
            <Printer aria-hidden className="size-4" />Print {counts[view] === 1 ? 'slip' : `all ${Math.min(counts[view], 100)} slips`}
          </a>
        </div>
      )}

      {orders.length === 0 ? (
        <p className="mt-6 rounded-card border border-dashed border-line bg-surface px-6 py-16 text-center text-muted">{query ? 'No orders match that search.' : empty[view]}</p>
      ) : (
        <ul className="mt-6 divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
          {orders.map((order) => {
            const paid = order.status === 'paid'
            const outlook = deliveryOutlook(order)
            return (
            <li key={order.orderNumber}>
              <Link href={`/admin/orders/${order.orderNumber}`} className="group grid gap-x-6 gap-y-2 px-5 py-4 transition-colors hover:bg-ivory md:grid-cols-[10rem_minmax(0,1fr)_7rem_8rem_11rem_1rem] md:items-center">
                <span>
                  <span className="block font-mono text-sm font-medium text-navy">{order.orderNumber}</span>
                  <span className="block text-xs text-muted">{formatAdminDate(order.createdAt)}</span>
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-sm text-navy">{order.fullName}{order.city && <span className="text-muted"> · {order.city}</span>}</span>
                  <span className="block truncate text-xs text-muted">{order.email}</span>
                </span>
                <span className="text-sm text-navy">{formatINRMinor(order.totalMinor)}<span className="block text-xs text-muted">{order.itemCount} {order.itemCount === 1 ? 'item' : 'items'}</span></span>
                <span className="flex flex-wrap gap-1.5"><PaymentBadge status={order.status} paymentMethod={order.paymentMethod} cashCollected={order.cashCollected} />{order.needsReview && <ReviewBadge />}</span>
                <span className="flex flex-col items-start gap-1">
                  <span className="flex flex-wrap gap-1.5"><FulfilmentBadge status={order.fulfilment} paid={paid} />{paid && <DelayBadge outlook={outlook} />}</span>
                  {paid && outlook.kind === 'expected' && <span className="text-xs text-muted">Due {formatDeliveryDate(outlook.date)}</span>}
                  {paid && order.fulfilment === 'out_for_delivery' && order.deliveryPerson && <span className="text-xs text-muted">With {order.deliveryPerson}</span>}
                </span>
                <ChevronRight aria-hidden className="hidden size-4 text-muted transition-transform group-hover:translate-x-0.5 md:block" />
              </Link>
            </li>
            )
          })}
        </ul>
      )}

      {(page > 1 || hasMore) && (
        <div className="mt-6 flex justify-between">
          {page > 1 ? <Link href={link({ page: page - 1 })} className="inline-flex min-h-11 items-center text-sm text-gold-ink underline underline-offset-4">Previous page</Link> : <span />}
          {hasMore && <Link href={link({ page: page + 1 })} className="inline-flex min-h-11 items-center text-sm text-gold-ink underline underline-offset-4">Next page</Link>}
        </div>
      )}
    </>
  )
}
