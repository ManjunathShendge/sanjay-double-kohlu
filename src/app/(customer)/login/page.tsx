import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { Suspense } from 'react'

import { Container } from '@/components/ui/container'
import { AuthPanel } from '@/features/auth/components/auth-panel'
import { LoginShowcase } from '@/features/auth/components/login-showcase'
import { authMode, loginErrorMessage, safeReturnTo } from '@/features/auth/model'
import { getCurrentCustomer } from '@/features/auth/server/session'
import { startingPrice } from '@/features/catalog/model'
import { getNewestProducts } from '@/features/catalog/server/storefront'
import { isGoogleSignInEnabled } from '@/lib/auth/providers'
import { isCustomerAuthConfigured } from '@/lib/auth/server'

import { photos } from '../../(shop)/_data/home'

export const metadata: Metadata = { title: 'Sign in or create an account', robots: { index: false, follow: false } }
type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> }

export default async function LoginPage(props: Props) {
  const newest = await getNewestProducts(3)
  const products = newest.map((product) => ({ slug: product.slug, name: product.name, image: product.image, price: startingPrice(product) }))

  return (
    // Clip, not hidden: overflow-hidden would stop the sign-in card from sticking.
    <div className="relative isolate overflow-clip">
      <div aria-hidden className="pointer-events-none absolute -right-40 -top-40 -z-10 size-[36rem] rounded-full bg-gold/10 blur-3xl" />
      <div aria-hidden className="pointer-events-none absolute -bottom-48 -left-40 -z-10 size-[30rem] rounded-full bg-navy/5 blur-3xl" />
      <Container className="grid gap-8 py-10 sm:py-14 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,1fr)] lg:gap-12 lg:py-16 xl:gap-16">
        <div className="order-2 lg:order-1">
          <LoginShowcase products={products} backdrop={photos.press} />
        </div>
        {/* The sign-in card stays in view while the brand panel scrolls past. */}
        <div className="order-1 lg:sticky lg:top-8 lg:order-2 lg:self-start">
          <Suspense fallback={<PanelSkeleton />}>
            <LoginContent {...props} />
          </Suspense>
        </div>
      </Container>
    </div>
  )
}

async function LoginContent({ searchParams }: Props) {
  const params = await searchParams
  const returnTo = safeReturnTo(params.returnTo)
  const customer = await getCurrentCustomer()
  if (customer) redirect(returnTo)
  return (
    <AuthPanel
      initialMode={authMode(params.mode)}
      returnTo={returnTo}
      enabled={isCustomerAuthConfigured()}
      googleEnabled={await isGoogleSignInEnabled()}
      initialError={loginErrorMessage(params.error)}
    />
  )
}

function PanelSkeleton() {
  return (
    <div role="status" aria-label="Preparing sign-in" className="rounded-card border border-line bg-surface p-7 sm:p-10">
      <div className="h-14 animate-pulse rounded-full bg-parchment motion-reduce:animate-none" />
      <div className="mt-9 h-10 w-2/3 animate-pulse rounded-btn bg-parchment motion-reduce:animate-none" />
      <div className="mt-8 space-y-5">
        {[0, 1].map((row) => <div key={row} className="h-13 animate-pulse rounded-btn bg-parchment motion-reduce:animate-none" />)}
        <div className="h-14 animate-pulse rounded-btn bg-navy/20 motion-reduce:animate-none" />
      </div>
    </div>
  )
}
