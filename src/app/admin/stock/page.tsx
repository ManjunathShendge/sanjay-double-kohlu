import type { Metadata } from 'next'
import { Suspense } from 'react'

import { StockEditor } from '@/features/admin/components/stock-editor'
import { requireAdmin } from '@/features/admin/server/auth'
import { listStock } from '@/features/admin/server/stock'

export const metadata: Metadata = { title: 'Stock' }

export default function AdminStockPage() {
  return (
    <>
      <h1 className="font-display text-4xl text-navy sm:text-5xl">Stock</h1>
      <p className="mt-3 max-w-2xl text-base leading-relaxed text-muted">
        Packs you track can only sell what is on the shelf, and show as sold out at 0. Untracked packs sell without a limit.
        Stock is held for 30 minutes while a customer pays, and taken off when the payment arrives.
      </p>
      <Suspense fallback={<p role="status" className="py-16 text-center text-muted">Loading stock…</p>}>
        <StockList />
      </Suspense>
    </>
  )
}

async function StockList() {
  await requireAdmin('Stock')
  return <StockEditor rows={await listStock()} />
}
