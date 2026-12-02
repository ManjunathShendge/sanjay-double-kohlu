import type { Metadata } from 'next'

import { BlogPreview } from './_components/blog-preview'
import { Bestsellers } from './_components/bestsellers'
import { CategoryRow } from './_components/category-row'
import { DealsOfTheDay } from './_components/deals-of-the-day'
import { Hero } from './_components/hero'
import { Newsletter } from './_components/newsletter'
import { OurStory } from './_components/our-story'
import { PressStrip } from './_components/press-strip'
import { PromiseBand } from './_components/promise-band'
import { PromoBento } from './_components/promo-bento'
import { ShopByUse } from './_components/shop-by-use'
import { SocialProof } from './_components/social-proof'
import { WhyUs } from './_components/why-us'
import {
  bestsellers,
  bestsellerTabs,
  categories,
  deals,
  partners,
  posts,
  pressMentions,
  reviews,
  uses,
} from './_data/home'

// Title and description come from the root layout defaults.
export const metadata: Metadata = {
  alternates: { canonical: '/' },
}

export default function HomePage() {
  return (
    <>
      <Hero />
      <PromiseBand />
      <CategoryRow categories={categories} />
      <PromoBento />
      <Bestsellers products={bestsellers} tabs={bestsellerTabs} />
      <ShopByUse uses={uses} />
      <DealsOfTheDay deals={deals} />
      <WhyUs />
      <SocialProof partners={partners} reviews={reviews} />
      <OurStory />
      <BlogPreview posts={posts} />
      <PressStrip mentions={pressMentions} />
      <Newsletter />
    </>
  )
}
