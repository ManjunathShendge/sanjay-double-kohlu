import type { Metadata } from 'next'
import { ArrowUpRight, PenLine, Search } from 'lucide-react'
import Link from 'next/link'
import { Suspense } from 'react'

import { AdminBrand, AdminMobileNav, AdminNav, AdminNavLinks, AdminUserMenu } from '@/features/admin/components/admin-shell'
import { getAdmin } from '@/features/admin/server/auth'

export const metadata: Metadata = {
  title: { default: 'Store admin', template: '%s · Store admin' },
  robots: { index: false, follow: false },
}

// The owner's workspace for orders and stock. Each page checks staff access itself;
// this layout only shows who is signed in.
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-full flex-1 bg-ivory print:bg-white">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-line bg-surface lg:flex print:hidden">
        <div className="flex h-18 shrink-0 items-center border-b border-line px-6">
          <AdminBrand />
        </div>
        <div className="flex-1 overflow-y-auto px-4 py-7">
          {/* The active link depends on the URL, so it streams in after the static shell. */}
          <Suspense fallback={<AdminNavLinks pathname={null} />}>
            <AdminNav />
          </Suspense>
        </div>
        <div className="p-4">
          <div className="relative overflow-hidden rounded-xl bg-navy p-5 text-white">
            <span aria-hidden className="pointer-events-none absolute -right-8 -top-10 size-28 rounded-full bg-gold/30 blur-2xl" />
            <PenLine aria-hidden className="relative size-5 text-gold-light" />
            <p className="relative mt-3 font-display text-xl leading-tight">Products live in Studio</p>
            <p className="relative mt-1.5 text-xs leading-relaxed text-white/70">Add products, change prices and update photos.</p>
            {/* A full page load: the Studio's CSS would otherwise stay behind and strip the admin's spacing. */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a href="/studio" className="relative mt-4 inline-flex h-9 items-center gap-1.5 rounded-lg bg-gold px-3.5 text-xs font-semibold text-navy-ink transition-colors hover:bg-gold-light">
              Open Studio <ArrowUpRight aria-hidden className="size-3.5" />
            </a>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col lg:pl-64 print:pl-0">
        <header className="sticky top-0 z-30 border-b border-line bg-surface/85 backdrop-blur-xl print:hidden">
          <div className="mx-auto flex h-18 max-w-360 items-center gap-3 px-5 sm:gap-4 sm:px-8 lg:px-10">
            <Suspense fallback={<div className="size-10 rounded-lg border border-line lg:hidden" />}>
              <AdminMobileNav />
            </Suspense>
            <div className="min-w-0 md:hidden [&_img]:h-8 max-[420px]:[&_.font-display]:hidden">
              <AdminBrand />
            </div>
            <form action="/admin/orders" role="search" className="relative hidden w-full max-w-md md:block">
              <label htmlFor="admin-search" className="sr-only">Search orders</label>
              <Search aria-hidden className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted" />
              <input
                id="admin-search"
                name="q"
                type="search"
                placeholder="Search orders by number, name, email or phone"
                className="h-11 w-full rounded-xl border border-line bg-ivory pl-11 pr-4 text-sm text-navy outline-none transition-colors placeholder:text-muted focus:border-gold focus:bg-surface"
              />
            </form>
            <div className="ml-auto flex items-center gap-2 sm:gap-3">
              <Link href="/" className="hidden h-10 items-center gap-1.5 rounded-lg px-3 text-sm font-medium text-navy transition-colors hover:bg-navy-soft sm:inline-flex">
                View store <ArrowUpRight aria-hidden className="size-4 text-muted" />
              </Link>
              <span aria-hidden className="hidden h-7 w-px bg-line sm:block" />
              <Suspense fallback={<div className="h-12 w-12 rounded-xl sm:w-52" />}>
                <UserMenu />
              </Suspense>
            </div>
          </div>
        </header>
        <main id="admin-main" className="mx-auto w-full max-w-360 flex-1 px-5 py-8 sm:px-8 lg:px-10 lg:py-10 print:max-w-none print:p-0">{children}</main>
      </div>
    </div>
  )
}

async function UserMenu() {
  const admin = await getAdmin()
  if (!admin) return null
  return <AdminUserMenu name={admin.name} email={admin.email} />
}
