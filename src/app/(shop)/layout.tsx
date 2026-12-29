import { draftMode } from 'next/headers'
import { Suspense } from 'react'

import { AnnouncementBar } from '@/components/layout/announcement-bar'
import { FloatingActions } from '@/components/layout/floating-actions'
import { NavigationLoader } from '@/components/layout/navigation-loader'
import { SiteFooter } from '@/components/layout/site-footer'
import { SiteHeader } from '@/components/layout/site-header'
import { CartProvider } from '@/features/cart/components/cart-provider'
import { isSanityConfigured } from '@/sanity/env'
import { SanityLive } from '@/sanity/lib/live'

import { getStorefrontCatalog } from '@/features/catalog/server/storefront'
import { productsInCollection } from '@/features/catalog/model'
import { getStorefrontSettings } from '@/features/content/server/queries'

// Storefront layout. Sanity Live lives here, not in the root layout, because the
// embedded Studio must not render it. It must appear only once in the tree.
export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  const [{ products: shopProducts, collections: catalogCollections }, settings] = await Promise.all([
    getStorefrontCatalog(),
    getStorefrontSettings(),
  ])
  const navLinks = [{ label: 'Shop All', href: '/collections/all' }, ...catalogCollections.filter(c => c.showInNavigation).map(c => ({ label: c.title, href: `/collections/${c.slug}` }))]
  return (
    <CartProvider products={shopProducts}>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-60 focus:rounded-lg focus:bg-navy focus:px-4 focus:py-2 focus:text-white"
      >
        Skip to content
      </a>
      <AnnouncementBar announcement={settings.announcement} />
      <SiteHeader
        navLinks={navLinks}
        categories={catalogCollections.filter((c) => c.showInNavigation).map((c) => ({ name: c.title, href: `/collections/${c.slug}`, count: productsInCollection(shopProducts, c.id).length }))}
      />
      <main id="main" className="flex-1">
        {children}
      </main>
      <SiteFooter collections={catalogCollections} settings={settings} />
      {/* Until a separate WhatsApp number is set in Sanity, chats go to the main phone number. */}
      <FloatingActions whatsappNumber={settings.whatsappNumber ?? settings.phoneNumbers[0] ?? null} />
      {/* It reads the URL, so without Suspense any page re-rendered after a publish fails. */}
      <Suspense fallback={null}>
        <NavigationLoader />
      </Suspense>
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
