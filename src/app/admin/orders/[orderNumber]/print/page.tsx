import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'

import { DeliverySlip } from '@/features/admin/components/delivery-slip'
import { PrintBar } from '@/features/admin/components/print-bar'
import { requireAdmin } from '@/features/admin/server/auth'
import { getPrintableOrders } from '@/features/admin/server/orders'
import { getStorefrontSettings } from '@/features/content/server/queries'

export const metadata: Metadata = { title: 'Delivery slip' }

export default function PrintOrderPage({ params }: PageProps<'/admin/orders/[orderNumber]/print'>) {
  return (
    <Suspense fallback={<p role="status" className="py-16 text-center text-muted">Loading slip…</p>}>
      <Slip params={params} />
    </Suspense>
  )
}

async function Slip({ params }: Pick<PageProps<'/admin/orders/[orderNumber]/print'>, 'params'>) {
  await requireAdmin('Print delivery slip')
  const { orderNumber } = await params
  const [orders, settings] = await Promise.all([getPrintableOrders({ orderNumber }), getStorefrontSettings()])
  if (!orders.length) notFound()
  return (
    <>
      <PrintBar orderNumbers={[orders[0].orderNumber]} label={`Delivery slip for ${orders[0].orderNumber}`} />
      <DeliverySlip order={orders[0]} storePhone={settings.phoneNumbers[0] ?? null} />
    </>
  )
}
