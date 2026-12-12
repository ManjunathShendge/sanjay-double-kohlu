import {
  AlertTriangle,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Boxes,
  IndianRupee,
  PackageOpen,
  Receipt,
  Repeat,
  ShoppingCart,
  Sparkles,
  UserPlus,
  Users,
} from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'

import type { Compared, DashboardData, DashboardRange } from '@/features/admin/server/dashboard'
import { FULFILMENT_ADMIN_LABEL, type FulfilmentStatus } from '@/features/orders/model'
import { cn, formatINRMinor } from '@/lib/utils/format'

import { FulfilmentBadge, PaymentBadge, ReviewBadge } from '../badges'
import { LOW_STOCK } from '../../model'
import { DonutChart, RevenueChart } from './charts'

const RANGES: Array<{ value: DashboardRange; label: string }> = [
  { value: '7d', label: '7 days' },
  { value: '30d', label: '30 days' },
  { value: '90d', label: '90 days' },
]

// Fulfilment runs in order, so it reads as one navy scale from light to dark,
// with "New" in gold because it is the step that needs someone.
const STAGE_COLOR: Record<FulfilmentStatus, string> = {
  ordered: '#b8831a',
  packing: '#a9b5e6',
  packed: '#8696d8',
  out_for_delivery: '#4a5ca8',
  delivered: '#13205a',
}

const shortDate = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' })
const today = new Intl.DateTimeFormat('en-IN', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Asia/Kolkata' })

export function DashboardView({ data, adminName, now }: { data: DashboardData; adminName: string; now: Date }) {
  const period = `previous ${data.days} days`
  const fulfilmentTotal = Object.values(data.fulfilment).reduce((sum, value) => sum + value, 0)
  const cartRate = (value: Compared) => ({
    current: data.carts.started.current ? (value.current / data.carts.started.current) * 100 : 0,
    previous: data.carts.started.previous ? (value.previous / data.carts.started.previous) * 100 : 0,
  })
  const conversion = cartRate(data.carts.converted)

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-5 pb-2">
        <div>
          <p className="text-sm text-muted">{today.format(now)}</p>
          <h1 className="mt-1 font-display text-4xl leading-tight text-navy sm:text-[2.75rem]">
            Welcome back, <em className="text-gold-ink">{adminName.split(' ')[0]}</em>
          </h1>
          <p className="mt-1.5 text-sm text-muted">Here’s how the store has done over the last {data.days} days.</p>
        </div>
        <nav aria-label="Period" className="flex rounded-xl border border-line bg-surface p-1 shadow-card">
          {RANGES.map(({ value, label }) => (
            <Link
              key={value}
              href={value === '30d' ? '/admin' : `/admin?range=${value}`}
              aria-current={data.range === value ? 'page' : undefined}
              className={cn(
                'inline-flex h-9 items-center rounded-lg px-4 text-sm font-medium transition-colors',
                data.range === value ? 'bg-navy text-white' : 'text-ink/70 hover:text-navy',
              )}
            >
              {label}
            </Link>
          ))}
        </nav>
      </header>

      {(data.toPackNow > 0 || data.needsReview > 0) && (
        <div className="grid gap-3 md:grid-cols-2">
          {data.needsReview > 0 && (
            <Alert
              tone="crimson"
              icon={<AlertTriangle aria-hidden className="size-5" />}
              text={`${data.needsReview} ${data.needsReview === 1 ? 'payment needs' : 'payments need'} checking before you ship.`}
              href="/admin/orders?view=review"
              action="Review now"
            />
          )}
          {data.toPackNow > 0 && (
            <Alert
              tone="gold"
              icon={<PackageOpen aria-hidden className="size-5" />}
              text={`${data.toPackNow} paid ${data.toPackNow === 1 ? 'order is' : 'orders are'} waiting to be packed.`}
              href="/admin/orders"
              action="Open packing queue"
            />
          )}
        </div>
      )}

      <section aria-label="Key figures" className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi icon={IndianRupee} tone="navy" label="Revenue" value={formatINRMinor(data.revenue.current)} compared={data.revenue} period={period} />
        <Kpi icon={Receipt} tone="gold" label="Paid orders" value={data.orders.current.toLocaleString('en-IN')} compared={data.orders} period={period} />
        <Kpi icon={Users} tone="navy" label="Customers" value={data.customers.current.toLocaleString('en-IN')} compared={data.customers} period={period} />
        <Kpi icon={ShoppingCart} tone="gold" label="Average order" value={formatINRMinor(data.averageOrder.current)} compared={data.averageOrder} period={period} />
      </section>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <Panel title="Revenue overview" description="Paid orders, by day">
          <RevenueChart points={data.daily} />
        </Panel>
        <Panel
          title="Order status"
          description="Paid orders in this period"
          action={<PanelLink href="/admin/orders?view=all">All orders</PanelLink>}
        >
          <DonutChart
            centerLabel={fulfilmentTotal === 1 ? 'Paid order' : 'Paid orders'}
            slices={(Object.keys(STAGE_COLOR) as FulfilmentStatus[]).map((stage) => ({
              key: stage,
              label: FULFILMENT_ADMIN_LABEL[stage],
              value: data.fulfilment[stage],
              color: STAGE_COLOR[stage],
            }))}
          />
          <div className="mt-6 grid grid-cols-2 gap-3 border-t border-line pt-5">
            <MiniLink href="/admin/orders?view=unpaid" label="Awaiting payment" value={data.awaitingPayment} />
            <MiniLink href="/admin/orders?view=review" label="Needs review" value={data.needsReview} alert={data.needsReview > 0} />
          </div>
        </Panel>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Panel title="Product performance" description="Revenue by product">
          {data.products.length === 0 ? (
            <Empty icon={Sparkles} text="Best-selling products appear here after your first paid orders." />
          ) : (
            <ul className="flex flex-col gap-5">
              {data.products.map((product) => (
                // Phones: name and amount on one line, the bar underneath. Wider: name, bar, amount.
                <li key={product.name} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2.5 sm:grid-cols-[minmax(0,11rem)_minmax(0,1fr)_auto]">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-navy">{product.name}</p>
                    <p className="text-xs text-muted">{product.units} sold</p>
                  </div>
                  <div aria-hidden className="col-span-2 row-start-2 h-2 overflow-hidden rounded-full bg-navy-soft sm:col-span-1 sm:col-start-2 sm:row-start-1">
                    <div className="h-full rounded-full bg-navy" style={{ width: `${(product.revenueMinor / data.products[0].revenueMinor) * 100}%` }} />
                  </div>
                  <p className="text-right text-sm font-medium lining-nums tabular-nums text-navy">{formatINRMinor(product.revenueMinor)}</p>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel
          title="Stock status"
          description={data.stock.tracked ? `Lowest of ${data.stock.tracked} counted ${data.stock.tracked === 1 ? 'pack' : 'packs'}` : 'Packs you count on the shelf'}
          action={<PanelLink href="/admin/stock">Manage stock</PanelLink>}
        >
          {data.stock.tracked === 0 ? (
            <Empty
              icon={Boxes}
              text="You aren’t counting stock for any pack yet, so every pack sells without a limit."
              action={{ href: '/admin/stock', label: 'Set stock levels' }}
            />
          ) : (
            <>
              <div className="mb-4 grid grid-cols-3 gap-3">
                <StockCount label="Counted" value={data.stock.tracked} />
                <StockCount label="Low stock" value={data.stock.low} tone={data.stock.low ? 'gold' : undefined} />
                <StockCount label="Sold out" value={data.stock.out} tone={data.stock.out ? 'crimson' : undefined} />
              </div>
              <ul className="divide-y divide-line/70">
                {data.stock.rows.map((row) => (
                  <li key={row.sku} className="flex items-center gap-3.5 py-3">
                    <Thumb src={row.image} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-navy">{row.name}</p>
                      <p className="text-xs text-muted">{row.pack}<span className="sm:hidden"> · {row.available} left</span></p>
                    </div>
                    <p className="hidden w-12 text-right text-sm font-medium lining-nums tabular-nums text-navy sm:block">{row.available}</p>
                    <StockPill available={row.available} />
                  </li>
                ))}
              </ul>
            </>
          )}
        </Panel>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Panel title="Customers" description="People with a paid order">
          <div className="grid grid-cols-2 gap-x-4 gap-y-7 md:grid-cols-4">
            <Metric icon={Users} label="Customers" value={data.customers.current} compared={data.customers} />
            <Metric icon={UserPlus} label="New" value={data.customerMix.newCustomers.current} compared={data.customerMix.newCustomers} />
            <Metric icon={Repeat} label="Returning" value={data.customerMix.returning.current} compared={data.customerMix.returning} />
            <Metric icon={Sparkles} label="Repeat rate" value={`${data.customerMix.repeatRate}%`} note="All time" />
          </div>
        </Panel>

        <Panel title="Carts & checkout" description={`${data.carts.started.current} ${data.carts.started.current === 1 ? 'cart' : 'carts'} started in this period`}>
          <div className="grid flex-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col rounded-xl border border-line/80 bg-ivory/60 p-5">
              <p className="text-sm text-muted">Carts that became orders</p>
              <p className="mt-2 text-[1.75rem] font-semibold leading-none tracking-tight text-navy">{conversion.current.toFixed(1)}%</p>
              <div aria-hidden className="mt-4 h-2 overflow-hidden rounded-full bg-navy-soft">
                <div className="h-full rounded-full bg-navy" style={{ width: `${Math.min(100, conversion.current)}%` }} />
              </div>
              <div className="mt-auto pt-4">
                <Delta compared={conversion} points period={period} />
              </div>
            </div>
            <div className="flex flex-col rounded-xl border border-line/80 bg-ivory/60 p-5">
              <p className="text-sm text-muted">Abandoned carts</p>
              <p className="mt-2 text-[1.75rem] font-semibold leading-none tracking-tight text-navy">{data.carts.abandoned.current}</p>
              <p className="mt-3 text-xs leading-relaxed text-muted">Items left in the cart, untouched for over a day.</p>
              <div className="mt-auto pt-4">
                <Delta compared={data.carts.abandoned} upIsGood={false} period={period} />
              </div>
            </div>
          </div>
        </Panel>
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <Panel title="Recent orders" action={<PanelLink href="/admin/orders?view=all">View all</PanelLink>}>
          {data.recent.length === 0 ? (
            <Empty icon={Receipt} text="New orders show up here the moment a customer checks out." />
          ) : (
            <div className="-mx-6 overflow-x-auto">
              <table className="w-full min-w-xl text-sm">
                <thead>
                  <tr className="border-y border-line bg-ivory/70 text-left text-xs text-muted">
                    <th scope="col" className="py-2.5 pl-6 pr-3 font-medium">Order</th>
                    <th scope="col" className="px-3 py-2.5 font-medium">Customer</th>
                    <th scope="col" className="px-3 py-2.5 font-medium">Date</th>
                    <th scope="col" className="px-3 py-2.5 text-right font-medium">Amount</th>
                    <th scope="col" className="py-2.5 pl-3 pr-6 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line/70">
                  {data.recent.map((order) => (
                    <tr key={order.orderNumber} className="transition-colors hover:bg-ivory/70">
                      <td className="whitespace-nowrap py-3.5 pl-6 pr-3">
                        <Link href={`/admin/orders/${order.orderNumber}`} className="font-mono text-[0.8125rem] font-medium text-navy hover:text-gold-ink">{order.orderNumber}</Link>
                      </td>
                      <td className="max-w-40 truncate px-3 py-3.5 text-ink">{order.fullName}</td>
                      <td className="whitespace-nowrap px-3 py-3.5 text-muted">{shortDate.format(order.createdAt)}</td>
                      <td className="px-3 py-3.5 text-right font-medium lining-nums tabular-nums text-navy">{formatINRMinor(order.totalMinor)}</td>
                      <td className="py-3.5 pl-3 pr-6">
                        <span className="flex flex-wrap gap-1.5">
                          {order.status === 'paid' ? <FulfilmentBadge status={order.fulfilment} paid /> : <PaymentBadge status={order.status} />}
                          {order.needsReview && <ReviewBadge />}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>

        <Panel title="Top packs" description="Most units sold">
          {data.packs.length === 0 ? (
            <Empty icon={PackageOpen} text="Your most popular packs will rank here." />
          ) : (
            <ol className="divide-y divide-line/70">
              {data.packs.map((pack, i) => (
                <li key={pack.sku} className="flex items-center gap-3.5 py-3">
                  <span className="w-4 text-sm font-medium lining-nums tabular-nums text-muted">{i + 1}</span>
                  <Thumb src={pack.image} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-navy">{pack.name}</p>
                    <p className="text-xs text-muted">{pack.pack} · {formatINRMinor(pack.revenueMinor)}</p>
                  </div>
                  <span className="whitespace-nowrap rounded-full border border-line px-2.5 py-0.5 text-xs font-medium lining-nums tabular-nums text-navy">{pack.units} sold</span>
                </li>
              ))}
            </ol>
          )}
        </Panel>
      </div>
    </div>
  )
}

function Panel({ title, description, action, children }: { title: string; description?: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="flex min-w-0 flex-col rounded-2xl border border-line/80 bg-surface p-6 shadow-card">
      <header className="mb-6 flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h2 className="text-[1.0625rem] font-semibold text-navy">{title}</h2>
          {description && <p className="mt-0.5 text-xs text-muted">{description}</p>}
        </div>
        {action}
      </header>
      {children}
    </section>
  )
}

function PanelLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg border border-line px-3 text-xs font-medium text-navy transition-colors hover:border-navy/30 hover:bg-navy-soft">
      {children}
    </Link>
  )
}

const chipTone = {
  navy: 'bg-navy-soft text-navy',
  gold: 'bg-gold-soft text-gold-ink',
}

function Kpi({ icon: Icon, tone, label, value, compared, period }: {
  icon: typeof Users
  tone: keyof typeof chipTone
  label: string
  value: string
  compared: Compared
  period: string
}) {
  return (
    <div className="flex flex-col rounded-2xl border border-line/80 bg-surface p-6 shadow-card">
      <div className="flex items-start gap-4">
        <span className={cn('grid size-12 shrink-0 place-items-center rounded-xl', chipTone[tone])}>
          <Icon aria-hidden className="size-5.5" />
        </span>
        <div className="min-w-0">
          <p className="text-sm text-muted">{label}</p>
          <p className="mt-1.5 truncate text-[1.75rem] font-semibold leading-none tracking-tight text-navy">{value}</p>
        </div>
      </div>
      <div className="mt-5 border-t border-line/70 pt-4">
        <Delta compared={compared} period={period} />
      </div>
    </div>
  )
}

/**
 * Change against the previous period. Better is navy, worse is crimson; `points`
 * shows a difference in percentage points for figures that are already a rate.
 */
function Delta({ compared, period, upIsGood = true, points = false }: { compared: Compared; period: string; upIsGood?: boolean; points?: boolean }) {
  const { current, previous } = compared
  const change = points ? current - previous : previous ? ((current - previous) / previous) * 100 : null
  let badge: React.ReactNode
  if (change === null) {
    badge = current > 0
      ? <span className="rounded-full bg-gold-soft px-2 py-0.5 text-xs font-medium text-gold-ink">New</span>
      : <span className="text-xs font-medium text-muted">No change</span>
  } else if (Math.abs(change) < 0.05) {
    badge = <span className="text-xs font-medium text-muted">No change</span>
  } else {
    const up = change > 0
    const good = up === upIsGood
    const Arrow = up ? ArrowUpRight : ArrowDownRight
    badge = (
      <span className={cn('inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-xs font-semibold lining-nums tabular-nums', good ? 'bg-navy-soft text-navy' : 'bg-crimson/8 text-crimson')}>
        <Arrow aria-hidden className="size-3.5" />
        {Math.abs(change).toFixed(1)}{points ? ' pts' : '%'}
        <span className="sr-only">{up ? 'up' : 'down'}</span>
      </span>
    )
  }
  return (
    <p className="flex flex-wrap items-center gap-2">
      {badge}
      <span className="text-xs text-muted">vs {period}</span>
    </p>
  )
}

function Metric({ icon: Icon, label, value, compared, note }: { icon: typeof Users; label: string; value: number | string; compared?: Compared; note?: string }) {
  return (
    <div className="flex flex-col items-start">
      <span className="grid size-10 place-items-center rounded-full bg-navy-soft text-navy">
        <Icon aria-hidden className="size-4.5" />
      </span>
      <p className="mt-4 text-2xl font-semibold leading-none tracking-tight text-navy">{typeof value === 'number' ? value.toLocaleString('en-IN') : value}</p>
      <p className="mt-1.5 text-xs text-muted">{label}</p>
      <div className="mt-3">
        {compared ? <DeltaShort compared={compared} /> : <span className="text-xs text-muted">{note}</span>}
      </div>
    </div>
  )
}

/** The same change badge without the period, for narrow columns. */
function DeltaShort({ compared }: { compared: Compared }) {
  const { current, previous } = compared
  if (!previous) return current > 0 ? <span className="rounded-full bg-gold-soft px-2 py-0.5 text-xs font-medium text-gold-ink">New</span> : <span className="text-xs text-muted">No change</span>
  const change = ((current - previous) / previous) * 100
  if (Math.abs(change) < 0.05) return <span className="text-xs text-muted">No change</span>
  const up = change > 0
  const Arrow = up ? ArrowUpRight : ArrowDownRight
  return (
    <span className={cn('inline-flex items-center gap-0.5 text-xs font-semibold lining-nums tabular-nums', up ? 'text-navy' : 'text-crimson')}>
      <Arrow aria-hidden className="size-3.5" />{Math.abs(change).toFixed(1)}%
      <span className="sr-only">{up ? 'up' : 'down'} on the previous period</span>
    </span>
  )
}

function MiniLink({ href, label, value, alert }: { href: string; label: string; value: number; alert?: boolean }) {
  return (
    <Link href={href} className="group flex items-center justify-between gap-2 rounded-xl border border-line/80 px-4 py-3 transition-colors hover:border-navy/30 hover:bg-ivory">
      <span>
        <span className="block text-xs text-muted">{label}</span>
        <span className={cn('mt-0.5 block text-lg font-semibold lining-nums tabular-nums', alert ? 'text-crimson' : 'text-navy')}>{value}</span>
      </span>
      <ArrowRight aria-hidden className="size-4 text-muted transition-transform group-hover:translate-x-0.5" />
    </Link>
  )
}

function StockCount({ label, value, tone }: { label: string; value: number; tone?: 'gold' | 'crimson' }) {
  return (
    <div className="rounded-xl border border-line/80 bg-ivory/60 px-4 py-3">
      <p className="text-xs text-muted">{label}</p>
      <p className={cn('mt-0.5 text-lg font-semibold lining-nums tabular-nums', tone === 'crimson' ? 'text-crimson' : tone === 'gold' ? 'text-gold-ink' : 'text-navy')}>{value}</p>
    </div>
  )
}

function StockPill({ available }: { available: number }) {
  const [label, tone] = available === 0
    ? ['Sold out', 'bg-crimson text-white']
    : available <= LOW_STOCK ? ['Low stock', 'bg-gold-soft text-gold-ink'] : ['In stock', 'bg-navy-soft text-navy']
  return <span className={cn('w-22 shrink-0 rounded-full px-2.5 py-1 text-center text-xs font-medium', tone)}>{label}</span>
}

function Thumb({ src }: { src: string | null }) {
  return (
    <span className="relative size-11 shrink-0 overflow-hidden rounded-lg border border-line/70 bg-parchment">
      {src && <Image src={src} alt="" fill sizes="44px" className="object-cover" />}
    </span>
  )
}

function Empty({ icon: Icon, text, action }: { icon: typeof Users; text: string; action?: { href: string; label: string } }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-line px-6 py-10 text-center">
      <span className="grid size-11 place-items-center rounded-full bg-navy-soft text-navy">
        <Icon aria-hidden className="size-5" />
      </span>
      <p className="mt-4 max-w-xs text-sm leading-relaxed text-muted">{text}</p>
      {action && (
        <Link href={action.href} className="mt-5 inline-flex h-9 items-center gap-1.5 rounded-lg bg-navy px-4 text-xs font-semibold text-white transition-colors hover:bg-navy-deep">
          {action.label} <ArrowRight aria-hidden className="size-3.5" />
        </Link>
      )}
    </div>
  )
}

function Alert({ tone, icon, text, href, action }: { tone: 'gold' | 'crimson'; icon: React.ReactNode; text: string; href: string; action: string }) {
  return (
    <div className={cn('flex flex-wrap items-center justify-between gap-3 rounded-xl border px-5 py-3.5', tone === 'crimson' ? 'border-crimson/25 bg-crimson/5 text-crimson' : 'border-gold/40 bg-gold-soft/70 text-gold-ink')}>
      <p className="flex items-center gap-3 text-sm font-medium">{icon}{text}</p>
      <Link href={href} className="inline-flex items-center gap-1 text-sm font-semibold underline-offset-4 hover:underline">
        {action} <ArrowRight aria-hidden className="size-4" />
      </Link>
    </div>
  )
}
