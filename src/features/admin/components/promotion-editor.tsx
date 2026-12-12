import { ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { getStorefrontCatalog } from '@/features/catalog/server/storefront'
import { SHIPPING_FLAT_MINOR } from '@/features/orders/model'
import { getActivePromotions, getPromotion } from '@/features/promotions/server/promotions'

import { requireAdmin } from '../server/auth'
import { PromotionForm } from './promotion-form'

/** Loads what the offer form needs: the offer, the published catalog, and the other live offers. */
export async function PromotionEditor({ id }: { id?: string }) {
  await requireAdmin('Offer editor')
  const [promotion, catalog, live] = await Promise.all([id ? getPromotion(id) : null, getStorefrontCatalog(), getActivePromotions()])
  if (id && !promotion) notFound()
  return (
    <>
      <Link href="/admin/promotions" className="inline-flex min-h-11 items-center gap-2 text-sm text-muted hover:text-navy">
        <ArrowLeft aria-hidden className="size-4" /> All offers
      </Link>
      <h1 className="font-display text-4xl text-navy sm:text-5xl">{promotion?.name ?? 'New offer'}</h1>
      <PromotionForm
        promotion={promotion ?? undefined}
        products={catalog.products}
        collections={catalog.collections.map(({ id: collectionId, title }) => ({ id: collectionId, title }))}
        otherPromotions={live.filter((other) => other.id !== id)}
        shippingMinor={SHIPPING_FLAT_MINOR}
      />
    </>
  )
}
