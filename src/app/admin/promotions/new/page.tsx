import type { Metadata } from 'next'
import { Suspense } from 'react'

import { PromotionEditor } from '@/features/admin/components/promotion-editor'

export const metadata: Metadata = { title: 'New offer' }

export default function NewPromotionPage() {
  return (
    <Suspense fallback={<p role="status" className="py-16 text-center text-muted">Loading…</p>}>
      <PromotionEditor />
    </Suspense>
  )
}
