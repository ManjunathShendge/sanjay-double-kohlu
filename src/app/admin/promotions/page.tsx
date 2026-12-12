import type { Metadata } from 'next'
import { Plus } from 'lucide-react'
import Link from 'next/link'
import { Suspense } from 'react'

import { PromotionList } from '@/features/admin/components/promotion-list'
import { requireAdmin } from '@/features/admin/server/auth'
import { listPromotions } from '@/features/promotions/server/promotions'

export const metadata: Metadata = { title: 'Offers & coupons' }

export default function AdminPromotionsPage() {
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl text-navy sm:text-5xl">Offers &amp; coupons</h1>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-muted">
            Coupons apply when a shopper enters the code; automatic offers apply on their own. When offers cannot be combined,
            the shopper always gets the one that saves the most.
          </p>
        </div>
        <Link href="/admin/promotions/new" className="inline-flex h-12 items-center gap-2 rounded-btn bg-navy px-5 text-label font-medium uppercase tracking-[0.16em] text-white transition-colors hover:bg-navy-deep">
          <Plus aria-hidden className="size-4" /> New offer
        </Link>
      </div>
      <Suspense fallback={<p role="status" className="py-16 text-center text-muted">Loading offers…</p>}>
        <Promotions />
      </Suspense>
    </>
  )
}

async function Promotions() {
  await requireAdmin('Offers & coupons')
  return <PromotionList promotions={await listPromotions()} now={new Date()} />
}
