import type { Metadata } from 'next'
import Link from 'next/link'
import { Suspense } from 'react'

import { Container } from '@/components/ui/container'
import { normalizeOrderNumber } from '@/features/orders/model'
import { OrderLookupForm } from '@/features/orders/components/order-lookup-form'

export const metadata: Metadata = {
  title: 'Track your order',
  description: 'Find your order with its order number and the email or phone number used at checkout.',
  robots: { index: false, follow: true },
}

export default function Page({ searchParams }: PageProps<'/track'>) {
  return (
    <Container className="py-14 sm:py-20">
      <div className="mx-auto max-w-xl">
        <p className="text-xs uppercase tracking-[0.25em] text-gold-ink">Order tracking</p>
        <h1 className="mt-4 font-display text-4xl text-navy sm:text-5xl">Track your order</h1>
        <p className="mt-5 text-sm leading-relaxed text-muted">Enter the order number from your confirmation email, with the email address or phone number you gave at checkout. No account needed.</p>
        <div className="mt-9">
          <Suspense fallback={<OrderLookupForm />}>
            <PrefilledForm searchParams={searchParams} />
          </Suspense>
        </div>
        <p className="mt-6 text-sm leading-relaxed text-muted">
          Have an account? <Link href="/account#orders" className="text-gold-ink underline underline-offset-4">Sign in to see all your orders</Link>, including guest orders placed with the same verified email.
        </p>
      </div>
    </Container>
  )
}

async function PrefilledForm({ searchParams }: { searchParams: PageProps<'/track'>['searchParams'] }) {
  const { order } = await searchParams
  return <OrderLookupForm orderNumber={normalizeOrderNumber(order) ?? ''} />
}
