'use client'

import { Boxes, PackageOpen } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

import { cn } from '@/lib/utils/format'

const links = [
  { href: '/admin', label: 'Orders', icon: PackageOpen, match: (path: string) => path === '/admin' || path.startsWith('/admin/orders') },
  { href: '/admin/stock', label: 'Stock', icon: Boxes, match: (path: string) => path.startsWith('/admin/stock') },
]

export function AdminNav() {
  const pathname = usePathname()
  return (
    <nav aria-label="Admin" className="order-last flex w-full gap-1 rounded-full border border-line bg-ivory p-1 md:order-none md:w-auto">
      {links.map(({ href, label, icon: Icon, match }) => {
        const active = match(pathname)
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? 'page' : undefined}
            className={cn('inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-full px-5 text-label font-medium uppercase tracking-[0.16em] transition-colors md:flex-none', active ? 'bg-navy text-white' : 'text-navy/70 hover:text-navy')}
          >
            <Icon aria-hidden className="size-4" />{label}
          </Link>
        )
      })}
    </nav>
  )
}
