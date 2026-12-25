import type { Metadata } from 'next'
import { getStorefrontCatalog } from '@/features/catalog/server/storefront'
import { homeFaqs } from '@/features/content/home-faqs'
import { getPosts, getReviews, getStorefrontSettings } from '@/features/content/server/queries'
import { publishedFetchOptions } from '@/sanity/lib/live'
import { activeVariants, productsInCollection, startingPrice } from '@/features/catalog/model'
import type { ProductSummary } from '@/features/catalog/types'
import { Benefits } from './_components/benefits'
import { Bestsellers } from './_components/bestsellers'
import { Comparison } from './_components/comparison'
import { HomeFaq } from './_components/home-faq'
import { HowItsMade } from './_components/how-its-made'
import { Intro } from './_components/intro'
import { Journal } from './_components/journal'
import { Quality } from './_components/quality'
import { Reviews } from './_components/reviews'
import { CategoryRow } from './_components/category-row'
import { DeliverySeal } from './_components/delivery-seal'
import { Hero } from './_components/hero'
import { OurStory } from './_components/our-story'
import { PromiseBand } from './_components/promise-band'
import { PromoBento } from './_components/promo-bento'
import { ShopByUse, type UseCard } from './_components/shop-by-use'
import { ShopWays } from './_components/shop-ways'
import { VisitUs } from './_components/visit-us'
import { WhyUs } from './_components/why-us'
import { uses } from './_data/home'
import { sampleReviews } from './_data/sample-reviews'

export const metadata: Metadata = { alternates: { canonical: '/' } }

export default async function HomePage() {
  const [{ products, collections }, settings, reviews, posts] = await Promise.all([
    getStorefrontCatalog(),
    getStorefrontSettings(),
    getReviews(),
    getPosts(publishedFetchOptions, 1, 3),
  ])
  const categories = collections.filter(c => c.showInNavigation).map(c => {
    const inCollection = productsInCollection(products, c.id)
    // Without its own cover photo, a collection borrows its first product's photo.
    return {
      name: c.title, href: `/collections/${c.slug}`, count: inCollection.length,
      image: c.image ?? inCollection.find(p => p.image)?.image,
    }
  }).filter(c => c.count > 0).slice(0, 8)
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
  // FAQPage structured data, so the answers can appear directly in search results.
  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: homeFaqs.map((faq) => ({ '@type': 'Question', name: faq.question, acceptedAnswer: { '@type': 'Answer', text: faq.answer } })),
  }
  return <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema).replace(/</g, '\\u003c') }} />
    <Hero productSlugs={products.map(p => p.slug)} />
    <Bestsellers products={summaries} tabs={tabs} />
    {categories.length > 0 && <CategoryRow categories={categories} />}
    <DeliverySeal />
    <PromiseBand />
    <Intro categories={categories.map(c => ({ name: c.name, href: c.href }))} />
    <PromoBento collectionSlugs={collections.map(c => c.slug)} />
    <HowItsMade />
    {publishedUses.length > 0 && <ShopByUse uses={publishedUses} />}
    <Comparison />
    <Benefits collectionSlugs={collections.map(c => c.slug)} />
    <WhyUs />
    <Quality fssaiLicence={settings.fssaiLicence} />
    {/* Invented sample reviews preview the design under `next dev` only, until real ones exist. */}
    <Reviews reviews={reviews.length || process.env.NODE_ENV !== 'development' ? reviews : sampleReviews} sample={!reviews.length && process.env.NODE_ENV === 'development'} />
    <OurStory />
    <ShopWays />
    <VisitUs />
    <Journal posts={posts} />
    <HomeFaq phone={settings.phoneNumbers[0] ?? null} email={settings.supportEmail} />
  </>
}
