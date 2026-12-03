import type { Metadata } from 'next'
import { ExternalLink } from 'lucide-react'
import Link from 'next/link'
import { Suspense } from 'react'

import { Logo } from '@/components/layout/logo'
import { AdminNav } from '@/features/admin/components/admin-nav'

export const metadata: Metadata = {
  title: { default: 'Store admin', template: '%s · Store admin' },
  robots: { index: false, follow: false },
}

// The owner's workspace for orders and stock. Each page checks staff access itself.
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-full flex-1 flex-col bg-ivory">
      <header className="sticky top-0 z-30 border-b border-line bg-surface/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-340 flex-wrap items-center justify-between gap-x-6 gap-y-3 px-5 py-3 sm:px-8">
          <div className="flex items-center gap-4">
            <Logo className="[&_img]:h-9! sm:[&_img]:h-10!" />
            <span className="hidden rounded-full border border-gold/40 bg-gold-soft px-3 py-1 text-micro font-medium uppercase tracking-[0.2em] text-gold-ink sm:inline">Admin</span>
          </div>
          {/* The active tab depends on the URL, so it streams in after the static shell. */}
          <Suspense fallback={<div className="order-last h-12 w-full rounded-full border border-line bg-ivory md:order-none md:w-56" />}>
            <AdminNav />
          </Suspense>
          <div className="flex items-center gap-5 text-sm">
            <Link href="/studio" className="inline-flex min-h-11 items-center gap-1.5 text-muted hover:text-navy">Products (Studio) <ExternalLink aria-hidden className="size-3.5" /></Link>
            <Link href="/" className="inline-flex min-h-11 items-center gap-1.5 text-muted hover:text-navy">View store <ExternalLink aria-hidden className="size-3.5" /></Link>
          </div>
        </div>
      </header>
      <main id="admin-main" className="mx-auto w-full max-w-340 flex-1 px-5 py-8 sm:px-8 sm:py-10">{children}</main>
    </div>
  )
}
