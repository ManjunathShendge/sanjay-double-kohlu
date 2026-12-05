import type { Metadata } from 'next'
import { Suspense } from 'react'

import { PromotionEditor } from '@/features/admin/components/promotion-editor'

export const metadata: Metadata = { title: 'Edit offer' }

export default function EditPromotionPage({ params }: PageProps<'/admin/promotions/[id]'>) {
  return (
    <Suspense fallback={<p role="status" className="py-16 text-center text-muted">Loading offer…</p>}>
      <Editor params={params} />
    </Suspense>
  )
}

async function Editor({ params }: Pick<PageProps<'/admin/promotions/[id]'>, 'params'>) {
  const { id } = await params
  return <PromotionEditor id={id} />
}
