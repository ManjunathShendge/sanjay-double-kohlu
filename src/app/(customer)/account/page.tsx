import type { Metadata } from 'next'
import { Suspense } from 'react'
import { Container } from '@/components/ui/container'
import { ButtonLink } from '@/components/ui/button'
import { SignOut } from '@/features/auth/components/sign-out'
import { requireCustomer } from '@/features/auth/server/session'
import { FULFILMENT_LABEL, ORDER_STATUS_LABEL, formatDeliveryDate } from '@/features/orders/model'
import { listCustomerOrders } from '@/features/orders/server/queries'
import { formatINRMinor } from '@/lib/utils/format'
import Link from 'next/link'

export const metadata: Metadata = { title: 'My account', robots: { index: false, follow: false } }

export default function AccountPage() {
  return <Container className="py-14 sm:py-20"><Suspense fallback={<p role="status" className="py-12 text-center text-muted">Loading your account…</p>}><CustomerAccount /></Suspense></Container>
}

async function CustomerAccount() {
  const customer = await requireCustomer()
  const orders = await listCustomerOrders(customer)
  return <div className="mx-auto max-w-3xl">
    <p className="text-xs uppercase tracking-[0.25em] text-gold-ink">My account</p>
    <h1 className="mt-4 break-words font-display text-4xl text-navy sm:text-5xl">Welcome, <em>{customer.name}.</em></h1>
    <p className="mt-5 text-sm leading-relaxed text-muted">Your place at Sanjay Kohlu Wale India Private Limited.</p>
    <section className="mt-10 rounded-card border border-line bg-surface p-6 sm:p-9" aria-labelledby="profile-heading">
      <h2 id="profile-heading" className="font-display text-3xl text-navy">Your profile</h2>
      <dl className="mt-6 divide-y divide-line text-sm">
        <div className="grid gap-2 py-4 sm:grid-cols-[10rem_1fr]"><dt className="text-muted">Name</dt><dd className="break-words text-navy">{customer.name}</dd></div>
        <div className="grid gap-2 py-4 sm:grid-cols-[10rem_1fr]"><dt className="text-muted">Email</dt><dd className="break-all text-navy">{customer.email}</dd></div>
        <div className="grid gap-2 py-4 sm:grid-cols-[10rem_1fr]"><dt className="text-muted">Sign-in method</dt><dd className="text-navy">{customer.signInMethod}</dd></div>
      </dl>
    </section>
    <section id="orders" className="mt-8 scroll-mt-32 rounded-card border border-line bg-surface p-6 sm:p-9" aria-labelledby="orders-heading">
      <h2 id="orders-heading" className="font-display text-3xl text-navy">Your orders</h2>
      {orders.length === 0
        ? <p className="mt-4 text-sm text-muted">Orders you place while signed in will appear here, along with orders placed as a guest with your verified email. Looking for another order? <Link href="/track" className="text-gold-ink underline underline-offset-4">Find it with your order number</Link>.</p>
        : <ul className="mt-6 divide-y divide-line text-sm">
            {orders.map((order) => (
              <li key={order.orderNumber} className="flex flex-wrap items-center justify-between gap-3 py-4">
                <div>
                  <Link href={`/order-confirmation?order=${order.orderNumber}`} className="font-medium text-navy underline-offset-4 hover:underline">{order.orderNumber}</Link>
                  <p className="mt-1 text-xs text-muted">{order.createdAt.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' })} · {order.itemCount} {order.itemCount === 1 ? 'item' : 'items'} · {order.status !== 'paid' ? ORDER_STATUS_LABEL[order.status] : order.revisedOn && order.fulfilment !== 'delivered' ? `Delayed, now expected ${formatDeliveryDate(order.revisedOn)}` : FULFILMENT_LABEL[order.fulfilment]}</p>
                </div>
                <span className="font-medium text-navy">{formatINRMinor(order.totalMinor)}</span>
              </li>
            ))}
          </ul>}
    </section>
    <div className="mt-8 flex flex-wrap items-start justify-between gap-5"><ButtonLink href="/collections/all" variant="navy">Explore the collection</ButtonLink><SignOut /></div>
  </div>
}
