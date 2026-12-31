import type { Metadata } from 'next'
import { Suspense } from 'react'

import { Container } from '@/components/ui/container'
import { OrderConfirmationPage } from '@/features/checkout/components/order-confirmation-page'

export const metadata: Metadata = {
  title: 'Order Confirmation',
  description: 'Your order confirmation.',
  robots: { index: false, follow: false },
}

export default function Page({ searchParams }: PageProps<'/order-confirmation'>) {
  return (
    <Suspense fallback={<Container className="py-16"><p role="status" className="text-center text-sm text-muted">Loading your order…</p></Container>}>
      <OrderLoader searchParams={searchParams} />
    </Suspense>
  )
}

async function OrderLoader({ searchParams }: { searchParams: PageProps<'/order-confirmation'>['searchParams'] }) {
  const { order, key } = await searchParams
  return <OrderConfirmationPage orderNumber={order} accessKey={key} />
}
