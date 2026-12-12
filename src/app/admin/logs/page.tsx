import type { Metadata } from 'next'
import { Download } from 'lucide-react'
import Link from 'next/link'
import { Suspense } from 'react'

import { ActivityList } from '@/features/activity/components/activity-list'
import { ACTIVITY_CATEGORIES, ACTOR_LABEL, ACTOR_TYPES, CATEGORY_LABEL, parseActivityFilters, type ActivityFilters } from '@/features/activity/model'
import { getActivitySummary, listActivity } from '@/features/activity/server/queries'
import { requireAdmin } from '@/features/admin/server/auth'
import { cn } from '@/lib/utils/format'

export const metadata: Metadata = { title: 'Logs' }

const field = 'h-11 w-full rounded-btn border border-line bg-surface px-3.5 text-sm text-navy outline-none focus:border-gold'

export default function AdminLogsPage({ searchParams }: PageProps<'/admin/logs'>) {
  return (
    <>
      <h1 className="font-display text-4xl text-navy sm:text-5xl">Activity log</h1>
      <p className="mt-3 max-w-2xl text-base leading-relaxed text-muted">
        Every sign-in, account change, cart, order, payment, delivery step, stock change, offer and staff action, newest first.
        Entries can never be edited or deleted. Times are India time.
      </p>
      <Suspense fallback={<p role="status" className="py-16 text-center text-muted">Loading activity…</p>}>
        <Logs searchParams={searchParams} />
      </Suspense>
    </>
  )
}

function queryString(filters: Omit<ActivityFilters, 'page'>, page?: number) {
  const params = new URLSearchParams()
  if (filters.category) params.set('category', filters.category)
  if (filters.actor) params.set('actor', filters.actor)
  if (filters.query) params.set('q', filters.query)
  if (filters.from) params.set('from', filters.from)
  if (filters.to) params.set('to', filters.to)
  if (page && page > 1) params.set('page', String(page))
  const text = params.toString()
  return text ? `?${text}` : ''
}

async function Logs({ searchParams }: Pick<PageProps<'/admin/logs'>, 'searchParams'>) {
  await requireAdmin('Logs')
  const filters = parseActivityFilters(await searchParams)
  const [summary, { entries, hasMore }] = await Promise.all([getActivitySummary(), listActivity(filters)])
  const filtered = Boolean(filters.category || filters.actor || filters.query || filters.from || filters.to)

  return (
    <>
      <dl className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: 'Activity today', value: summary.today, alert: false },
          { label: 'Staff actions today', value: summary.staffToday, alert: false },
          { label: 'Failed sign-ins · 7 days', value: summary.failedWeek, alert: summary.failedWeek > 0 },
          { label: 'Refused admin access · 7 days', value: summary.deniedWeek, alert: summary.deniedWeek > 0 },
        ].map((stat) => (
          <div key={stat.label} className="rounded-card border border-line bg-surface p-5">
            <dt className="text-xs uppercase tracking-[0.16em] text-muted">{stat.label}</dt>
            <dd className={cn('mt-2 font-display text-4xl', stat.alert ? 'text-crimson' : 'text-navy')}>{stat.value}</dd>
          </div>
        ))}
      </dl>

      <form action="/admin/logs" className="mt-8 grid gap-3 rounded-card border border-line bg-surface p-5 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1.6fr_1fr_1fr_auto] lg:items-end">
        <label className="text-xs text-muted">Type
          <select name="category" defaultValue={filters.category ?? ''} className={cn(field, 'mt-1 cursor-pointer')}>
            <option value="">All activity</option>
            {ACTIVITY_CATEGORIES.map((category) => <option key={category} value={category}>{CATEGORY_LABEL[category]}</option>)}
          </select>
        </label>
        <label className="text-xs text-muted">Who
          <select name="actor" defaultValue={filters.actor ?? ''} className={cn(field, 'mt-1 cursor-pointer')}>
            <option value="">Everyone</option>
            {ACTOR_TYPES.map((actor) => <option key={actor} value={actor}>{ACTOR_LABEL[actor]}</option>)}
          </select>
        </label>
        <label className="text-xs text-muted">Search
          <input name="q" defaultValue={filters.query} placeholder="Email, order no., SKU, IP or words" className={cn(field, 'mt-1')} />
        </label>
        <label className="text-xs text-muted">From
          <input type="date" name="from" defaultValue={filters.from ?? ''} className={cn(field, 'mt-1')} />
        </label>
        <label className="text-xs text-muted">To
          <input type="date" name="to" defaultValue={filters.to ?? ''} className={cn(field, 'mt-1')} />
        </label>
        <div className="flex gap-2 sm:col-span-2 lg:col-span-1">
          <button type="submit" className="inline-flex h-11 cursor-pointer items-center rounded-btn bg-navy px-5 text-xs font-medium uppercase tracking-[0.16em] text-white transition-colors hover:bg-navy-deep">Filter</button>
          {filtered && <Link href="/admin/logs" className="inline-flex h-11 items-center px-2 text-sm text-muted underline-offset-4 hover:text-navy hover:underline">Clear</Link>}
        </div>
      </form>

      <div className="mt-5 flex justify-end">
        <a href={`/admin/logs/export${queryString(filters)}`}
          className="inline-flex h-11 items-center gap-2 rounded-btn border border-navy px-4 text-xs font-medium uppercase tracking-[0.16em] text-navy transition-colors hover:bg-navy hover:text-white">
          <Download aria-hidden className="size-4" />Export CSV
        </a>
      </div>

      <div className="mt-5">
        <ActivityList entries={entries} empty={filtered ? 'No activity matches these filters.' : 'No activity recorded yet.'} />
      </div>

      {(filters.page > 1 || hasMore) && (
        <div className="mt-6 flex justify-between">
          {filters.page > 1 ? <Link href={`/admin/logs${queryString(filters, filters.page - 1)}`} className="inline-flex min-h-11 items-center text-sm text-gold-ink underline underline-offset-4">Newer</Link> : <span />}
          {hasMore && <Link href={`/admin/logs${queryString(filters, filters.page + 1)}`} className="inline-flex min-h-11 items-center text-sm text-gold-ink underline underline-offset-4">Older</Link>}
        </div>
      )}
    </>
  )
}
