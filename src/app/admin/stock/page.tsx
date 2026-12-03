import type { Metadata } from 'next'
import { Suspense } from 'react'

import { StockEditor } from '@/features/admin/components/stock-editor'
import { requireAdmin } from '@/features/admin/server/auth'
import { listStock } from '@/features/admin/server/stock'

export const metadata: Metadata = { title: 'Stock' }

export default function AdminStockPage() {
  return (
    <>
      <p className="text-eyebrow font-medium uppercase tracking-[0.24em] text-gold-ink">Store admin</p>
      <h1 className="mt-2 font-display text-5xl text-navy">Stock</h1>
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
  await requireAdmin()
  return <StockEditor rows={await listStock()} />
}
