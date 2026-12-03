import type { Metadata } from 'next'
import { getStorefrontCatalog } from '@/features/catalog/server/storefront'
import { activeVariants, productsInCollection, startingPrice } from '@/features/catalog/model'
import type { ProductSummary } from '@/features/catalog/types'
import { Bestsellers } from './_components/bestsellers'
import { CategoryRow } from './_components/category-row'
import { Hero } from './_components/hero'
import { OurStory } from './_components/our-story'
import { PromiseBand } from './_components/promise-band'
import { PromoBento } from './_components/promo-bento'
import { ShopByUse, type UseCard } from './_components/shop-by-use'
import { WhyUs } from './_components/why-us'
import { uses } from './_data/home'

export const metadata: Metadata = { alternates: { canonical: '/' } }

export default async function HomePage() {
  const { products, collections } = await getStorefrontCatalog()
  const categories = collections.filter(c => c.showInNavigation).slice(0, 8).map(c => ({
    name: c.title, href: `/collections/${c.slug}`, image: c.image,
    count: productsInCollection(products, c.id).length,
  }))
  const summaries: ProductSummary[] = products.flatMap(product => {
    const variant = activeVariants(product).sort((a, b) => a.price - b.price)[0]
    if (!variant) return []
    const collection = collections.find(c => product.collectionIds.includes(c.id))
    return [{
      id: product.id, sku: variant.sku, slug: product.slug, name: product.name,
      size: variant.label, category: collection?.id ?? '', categoryLabel: collection?.title ?? 'Our collection',
      price: variant.price, mrp: variant.mrp ?? variant.price, image: product.image,
    }]
  })
  const tabs = [{ label: 'All products', value: 'all' }, ...collections
    .filter(c => summaries.some(p => p.category === c.id)).slice(0, 5)
    .map(c => ({ label: c.title, value: c.id }))]
  // Each "Shop by Use" panel appears once its collection is published and has products to buy.
  const publishedUses: UseCard[] = uses.flatMap(use => {
    const collection = collections.find(c => use.href === `/collections/${c.slug}`)
    if (!collection) return []
    const inUse = productsInCollection(products, collection.id).filter(p => startingPrice(p) !== null)
    if (!inUse.length) return []
    const prices = inUse.map(p => startingPrice(p)!)
    return [{
      ...use,
      count: inUse.length,
      fromPrice: Math.min(...prices),
      picks: inUse.slice(0, 3).map(p => ({ name: p.name, slug: p.slug, image: p.image, price: startingPrice(p)! })),
    }]
  })
  return <>
    <Hero productSlugs={products.map(p => p.slug)} />
    <PromiseBand />
    {categories.length > 0 && <CategoryRow categories={categories} />}
    <PromoBento collectionSlugs={collections.map(c => c.slug)} />
    <Bestsellers products={summaries} tabs={tabs} />
    {publishedUses.length > 0 && <ShopByUse uses={publishedUses} />}
    <WhyUs />
    <OurStory />
  </>
}
