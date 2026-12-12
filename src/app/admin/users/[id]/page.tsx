import type { Metadata } from 'next'
import { ArrowLeft, Mail, Phone } from 'lucide-react'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'

import { ActivityList } from '@/features/activity/components/activity-list'
import { listUserActivity } from '@/features/activity/server/queries'
import { FulfilmentBadge, PaymentBadge, formatAdminDate } from '@/features/admin/components/badges'
import { requireAdmin } from '@/features/admin/server/auth'
import { getUser } from '@/features/admin/server/users'
import { cn, formatINRMinor } from '@/lib/utils/format'

export const metadata: Metadata = { title: 'User' }

const pill = 'inline-flex items-center whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-medium'

export default function AdminUserPage({ params }: PageProps<'/admin/users/[id]'>) {
  return (
    <Suspense fallback={<p role="status" className="py-16 text-center text-muted">Loading user…</p>}>
      <UserContent params={params} />
    </Suspense>
  )
}

async function UserContent({ params }: Pick<PageProps<'/admin/users/[id]'>, 'params'>) {
  await requireAdmin('User details')
  const { id } = await params
  const user = await getUser(id)
  if (!user) notFound()
  const activity = await listUserActivity({ id: user.id, email: user.email })

  return (
    <>
      <Link href="/admin/users" className="inline-flex min-h-11 items-center gap-2 text-sm text-gold-ink"><ArrowLeft aria-hidden className="size-4" /> All users</Link>
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <h1 className="font-display text-4xl text-navy sm:text-5xl">{user.name || user.email}</h1>
        {user.isStaff && <span className={cn(pill, 'border-navy bg-navy text-white')}>Staff</span>}
        <span className={cn(pill, user.confirmed ? 'border-navy/20 bg-navy-soft text-navy' : 'border-gold/40 bg-gold-soft text-gold-ink')}>{user.confirmed ? 'Email confirmed' : 'Email not confirmed'}</span>
      </div>
      <p className="mt-2 text-sm text-muted">Joined {formatAdminDate(user.createdAt)} · last sign-in {user.lastSignInAt ? formatAdminDate(user.lastSignInAt) : 'never'} · {user.provider === 'google' ? 'Google sign-in' : 'Email & password'}</p>

      <div className="mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="space-y-6">
          <section aria-labelledby="orders-heading" className="rounded-card border border-line bg-surface p-6">
            <h2 id="orders-heading" className="font-display text-3xl text-navy">Orders</h2>
            <p className="mt-1 text-sm text-muted">{user.paidOrders} paid · {formatINRMinor(user.spentMinor)} spent</p>
            {user.orders.length === 0 ? <p className="mt-4 text-sm text-muted">No orders yet.</p> : (
              <ul className="mt-4 divide-y divide-line border-y border-line">
                {user.orders.map((order) => (
                  <li key={order.orderNumber}>
                    <Link href={`/admin/orders/${order.orderNumber}`} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm hover:bg-ivory">
                      <span><span className="font-mono font-medium text-navy">{order.orderNumber}</span><span className="block text-xs text-muted">{formatAdminDate(order.createdAt)}</span></span>
                      <span className="flex flex-wrap items-center gap-2">
                        <PaymentBadge status={order.status} />
                        <FulfilmentBadge status={order.fulfilment} paid={order.status === 'paid'} />
                        <span className="text-navy">{formatINRMinor(order.totalMinor)}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section aria-labelledby="activity-heading">
            <h2 id="activity-heading" className="font-display text-3xl text-navy">Activity</h2>
            <p className="mb-4 mt-1 text-sm text-muted">The latest 100 things this person did, or that happened to their account.</p>
            <ActivityList entries={activity} empty="No activity recorded for this account yet." />
          </section>
        </div>

        <aside className="space-y-6 lg:sticky lg:top-24">
          <section aria-labelledby="contact-heading" className="rounded-card border border-line bg-surface p-6 text-sm">
            <h2 id="contact-heading" className="font-display text-2xl text-navy">Contact</h2>
            <div className="mt-3 flex flex-col gap-1">
              {user.email && <a href={`mailto:${user.email}`} className="inline-flex min-h-10 items-center gap-2 break-all text-gold-ink hover:underline"><Mail aria-hidden className="size-4 shrink-0" />{user.email}</a>}
              {user.phone && <a href={`tel:${user.phone}`} className="inline-flex min-h-10 items-center gap-2 text-gold-ink hover:underline"><Phone aria-hidden className="size-4" />{user.phone}</a>}
            </div>
            <dl className="mt-4 space-y-2 border-t border-line pt-4">
              <div className="flex justify-between gap-4"><dt className="text-muted">Marketing emails</dt><dd className="text-navy">{user.marketingConsent ? 'Yes' : 'No'}</dd></div>
              <div className="flex justify-between gap-4"><dt className="text-muted">Wishlist</dt><dd className="text-navy">{user.wishlistCount} {user.wishlistCount === 1 ? 'product' : 'products'}</dd></div>
              <div className="flex justify-between gap-4"><dt className="text-muted">Reviews written</dt><dd className="text-navy">{user.reviewCount}</dd></div>
            </dl>
          </section>

          <section aria-labelledby="addresses-heading" className="rounded-card border border-line bg-surface p-6 text-sm">
            <h2 id="addresses-heading" className="font-display text-2xl text-navy">Saved addresses</h2>
            {user.addresses.length === 0 ? <p className="mt-3 text-muted">None saved.</p> : (
              <ul className="mt-3 space-y-4">
                {user.addresses.map((address, i) => (
                  <li key={i} className="leading-relaxed text-navy">
                    {address.isDefault && <span className={cn(pill, 'mb-1 border-gold/40 bg-gold-soft text-gold-ink')}>Default</span>}
                    <span className="block">{[address.fullName, address.addressLine1, address.addressLine2, [address.city, address.state, address.postalCode].filter(Boolean).join(', '), address.phone].filter(Boolean).join(' · ')}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </aside>
      </div>
    </>
  )
}
