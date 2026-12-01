import { draftMode } from 'next/headers'
import { Suspense } from 'react'

import { AnnouncementBar } from '@/components/layout/announcement-bar'
import { SiteFooter } from '@/components/layout/site-footer'
import { SiteHeader } from '@/components/layout/site-header'
import { CartProvider } from '@/features/cart/components/cart-provider'
import { isSanityConfigured } from '@/sanity/env'
import { SanityLive } from '@/sanity/lib/live'

import { categories, navLinks } from './_data/home'

// Storefront layout. Sanity Live lives here, not in the root layout, because the
// embedded Studio must not render it. It must appear only once in the tree.
export default function ShopLayout({ children }: { children: React.ReactNode }) {
  return (
    <CartProvider>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-60 focus:rounded-lg focus:bg-forest focus:px-4 focus:py-2 focus:text-white"
      >
        Skip to content
      </a>
      <AnnouncementBar />
      <SiteHeader
        navLinks={navLinks}
        categories={categories.map(({ name, href, count }) => ({ name, href, count }))}
      />
      <main id="main" className="flex-1">
        {children}
      </main>
      <SiteFooter />
      {isSanityConfigured && (
        <Suspense fallback={null}>
          <LiveContent />
        </Suspense>
      )}
    </CartProvider>
  )
}

// Reading draft mode is request-time work, so it sits behind its own boundary
// and never holds back the prerendered page.
async function LiveContent() {
  const { isEnabled: isDraftMode } = await draftMode()
  return <SanityLive includeDrafts={isDraftMode} />
}
