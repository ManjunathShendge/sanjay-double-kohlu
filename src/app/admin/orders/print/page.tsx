import type { Metadata } from 'next'
import Link from 'next/link'
import { Suspense } from 'react'

import { DeliverySlip } from '@/features/admin/components/delivery-slip'
import { PrintBar } from '@/features/admin/components/print-bar'
import { requireAdmin } from '@/features/admin/server/auth'
import { getPrintableOrders, orderView } from '@/features/admin/server/orders'
import { getStorefrontSettings } from '@/features/content/server/queries'

export const metadata: Metadata = { title: 'Delivery slips' }

/** Every order in one work queue, one slip per printed page. */
export default function PrintQueuePage({ searchParams }: PageProps<'/admin/orders/print'>) {
  return (
    <Suspense fallback={<p role="status" className="py-16 text-center text-muted">Loading slips…</p>}>
      <Slips searchParams={searchParams} />
    </Suspense>
  )
}

async function Slips({ searchParams }: Pick<PageProps<'/admin/orders/print'>, 'searchParams'>) {
  await requireAdmin('Print delivery slips')
  const view = orderView((await searchParams).view)
  const [orders, settings] = await Promise.all([getPrintableOrders({ view }), getStorefrontSettings()])
  if (!orders.length) {
    return (
      <p className="py-16 text-center text-muted">
        No orders to print in this queue. <Link href="/admin/orders" className="text-gold-ink underline underline-offset-4">Back to orders</Link>
      </p>
    )
  }
  return (
    <>
      <PrintBar orderNumbers={orders.map((order) => order.orderNumber)} label={`${orders.length} delivery ${orders.length === 1 ? 'slip' : 'slips'}, one per page`} />
      <div className="space-y-8 print:space-y-0">
        {orders.map((order) => <DeliverySlip key={order.orderNumber} order={order} storePhone={settings.phoneNumbers[0] ?? null} />)}
      </div>
    </>
  )
}
