import type { Metadata } from 'next'
import { ChevronRight, Search } from 'lucide-react'
import Link from 'next/link'
import { Suspense } from 'react'

import { formatAdminDate } from '@/features/admin/components/badges'
import { requireAdmin } from '@/features/admin/server/auth'
import { getUserSummary, listUsers } from '@/features/admin/server/users'
import { cn, formatINRMinor } from '@/lib/utils/format'

export const metadata: Metadata = { title: 'Users' }

const pill = 'inline-flex items-center whitespace-nowrap rounded-full border px-2 py-0.5 text-[0.7rem] font-medium'

export default function AdminUsersPage({ searchParams }: PageProps<'/admin/users'>) {
  return (
    <>
      <h1 className="font-display text-4xl text-navy sm:text-5xl">Users</h1>
      <p className="mt-3 max-w-2xl text-base leading-relaxed text-muted">Every customer and staff account, with their orders and spend. Open one to see everything they have done.</p>
      <Suspense fallback={<p role="status" className="py-16 text-center text-muted">Loading users…</p>}>
        <Users searchParams={searchParams} />
      </Suspense>
    </>
  )
}

async function Users({ searchParams }: Pick<PageProps<'/admin/users'>, 'searchParams'>) {
  await requireAdmin('Users')
  const params = await searchParams
  const query = typeof params.q === 'string' ? params.q : ''
  const page = Math.max(1, Number.parseInt(typeof params.page === 'string' ? params.page : '1', 10) || 1)
  const [summary, { users, hasMore }] = await Promise.all([getUserSummary(), listUsers({ query, page })])
  const link = (nextPage: number) => `/admin/users?${new URLSearchParams({ ...(query ? { q: query } : {}), ...(nextPage > 1 ? { page: String(nextPage) } : {}) })}`

  return (
    <>
      <dl className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: 'Accounts', value: summary.total },
          { label: 'New this week', value: summary.newThisWeek },
          { label: 'Signed in · 30 days', value: summary.activeMonth },
          { label: 'Have ordered', value: summary.buyers },
        ].map((stat) => (
          <div key={stat.label} className="rounded-card border border-line bg-surface p-5">
            <dt className="text-xs uppercase tracking-[0.16em] text-muted">{stat.label}</dt>
            <dd className="mt-2 font-display text-4xl text-navy">{stat.value}</dd>
          </div>
        ))}
      </dl>

      <form action="/admin/users" role="search" className="relative mt-8 w-full max-w-sm">
        <label htmlFor="user-search" className="sr-only">Search users</label>
        <Search aria-hidden className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted" />
        <input id="user-search" name="q" defaultValue={query} placeholder="Name, email or phone" className="h-12 w-full rounded-full border border-line bg-surface pl-11 pr-4 text-sm text-navy outline-none focus:border-gold" />
      </form>

      {users.length === 0 ? (
        <p className="mt-6 rounded-card border border-dashed border-line bg-surface px-6 py-16 text-center text-muted">{query ? 'No users match that search.' : 'No accounts yet.'}</p>
      ) : (
        <ul className="mt-6 divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
          {users.map((user) => (
            <li key={user.id}>
              <Link href={`/admin/users/${user.id}`} className="group grid gap-x-6 gap-y-2 px-5 py-4 transition-colors hover:bg-ivory md:grid-cols-[minmax(0,1fr)_9rem_9rem_7rem_1rem] md:items-center">
                <span className="min-w-0">
                  <span className="flex flex-wrap items-center gap-1.5">
                    <span className="truncate text-sm font-medium text-navy">{user.name || user.email}</span>
                    {user.isStaff && <span className={cn(pill, 'border-navy bg-navy text-white')}>Staff</span>}
                    {!user.confirmed && <span className={cn(pill, 'border-gold/40 bg-gold-soft text-gold-ink')}>Unconfirmed</span>}
                  </span>
                  <span className="block truncate text-xs text-muted">{user.email} · {user.provider === 'google' ? 'Google' : 'Email & password'}</span>
                </span>
                <span className="text-xs text-muted">Joined<span className="block text-sm text-navy">{formatAdminDate(user.createdAt)}</span></span>
                <span className="text-xs text-muted">Last sign-in<span className="block text-sm text-navy">{user.lastSignInAt ? formatAdminDate(user.lastSignInAt) : 'Never'}</span></span>
                <span className="text-xs text-muted">{user.paidOrders} {user.paidOrders === 1 ? 'order' : 'orders'}<span className="block text-sm text-navy">{formatINRMinor(user.spentMinor)}</span></span>
                <ChevronRight aria-hidden className="hidden size-4 text-muted transition-transform group-hover:translate-x-0.5 md:block" />
              </Link>
            </li>
          ))}
        </ul>
      )}

      {(page > 1 || hasMore) && (
        <div className="mt-6 flex justify-between">
          {page > 1 ? <Link href={link(page - 1)} className="inline-flex min-h-11 items-center text-sm text-gold-ink underline underline-offset-4">Previous page</Link> : <span />}
          {hasMore && <Link href={link(page + 1)} className="inline-flex min-h-11 items-center text-sm text-gold-ink underline underline-offset-4">Next page</Link>}
        </div>
      )}
    </>
  )
}
