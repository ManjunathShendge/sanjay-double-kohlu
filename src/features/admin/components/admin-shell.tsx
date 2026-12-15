'use client'

import { AnimatePresence, motion } from 'framer-motion'
import { ArrowUpRight, Boxes, ChevronDown, LayoutDashboard, LogOut, Menu, PackageOpen, PenLine, ScrollText, Store, TicketPercent, Users, X } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

import { useSignOut } from '@/features/auth/components/use-sign-out'
import { useIsClient } from '@/hooks/use-is-client'
import { cn } from '@/lib/utils/format'

import logoMark from '../../../../public/brand/logo.webp'

const workspace = [
  { href: '/admin', label: 'Overview', icon: LayoutDashboard, match: (path: string) => path === '/admin' },
  { href: '/admin/orders', label: 'Orders', icon: PackageOpen, match: (path: string) => path.startsWith('/admin/orders') },
  { href: '/admin/stock', label: 'Stock', icon: Boxes, match: (path: string) => path.startsWith('/admin/stock') },
  { href: '/admin/promotions', label: 'Offers & coupons', icon: TicketPercent, match: (path: string) => path.startsWith('/admin/promotions') },
  { href: '/admin/users', label: 'Users', icon: Users, match: (path: string) => path.startsWith('/admin/users') },
  { href: '/admin/logs', label: 'Logs', icon: ScrollText, match: (path: string) => path.startsWith('/admin/logs') },
]

// `fullLoad` links open with a real page load. The Studio's CSS resets every margin
// and padding in a layer that outranks Tailwind, and a client-side visit would leave
// it in the page and break the admin and store layout after leaving the Studio.
const store = [
  { href: '/studio', label: 'Products & content', icon: PenLine, fullLoad: true },
  { href: '/', label: 'View store', icon: Store, fullLoad: false },
]

export function AdminBrand() {
  return (
    <Link href="/admin" aria-label="Sanjay Kohlu Wale India Private Limited admin, overview" className="flex items-center">
      <Image src={logoMark} alt="" className="h-14 w-auto shrink-0" sizes="64px" />
    </Link>
  )
}

/**
 * The sidebar links. `pathname` is null in the prerendered shell, where no link is
 * highlighted until the real one streams in.
 */
export function AdminNavLinks({ pathname, onNavigate }: { pathname: string | null; onNavigate?: () => void }) {
  return (
    <nav aria-label="Admin" className="flex flex-col gap-8">
      <div>
        <p className="mb-2 px-3 text-micro font-medium uppercase tracking-[0.24em] text-muted">Workspace</p>
        <ul className="flex flex-col gap-1">
          {workspace.map(({ href, label, icon: Icon, match }) => {
            const active = pathname !== null && match(pathname)
            return (
              <li key={href}>
                <Link
                  href={href}
                  onClick={onNavigate}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'group flex h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors duration-200',
                    active ? 'bg-navy text-white shadow-[0_8px_20px_-12px_rgb(19_32_90/0.8)]' : 'text-ink/75 hover:bg-navy-soft hover:text-navy',
                  )}
                >
                  <Icon aria-hidden className={cn('size-4.5 shrink-0', active ? 'text-gold-light' : 'text-navy/60 group-hover:text-navy')} />
                  {label}
                </Link>
              </li>
            )
          })}
        </ul>
      </div>
      <div>
        <p className="mb-2 px-3 text-micro font-medium uppercase tracking-[0.24em] text-muted">Store</p>
        <ul className="flex flex-col gap-1">
          {store.map(({ href, label, icon: Icon, fullLoad }) => {
            const NavLink = fullLoad ? 'a' : Link
            return (
              <li key={href}>
                <NavLink
                  href={href}
                  onClick={onNavigate}
                  className="group flex h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium text-ink/75 transition-colors duration-200 hover:bg-navy-soft hover:text-navy"
                >
                  <Icon aria-hidden className="size-4.5 shrink-0 text-navy/60 group-hover:text-navy" />
                  {label}
                  <ArrowUpRight aria-hidden className="ml-auto size-3.5 text-muted opacity-0 transition-opacity group-hover:opacity-100" />
                </NavLink>
              </li>
            )
          })}
        </ul>
      </div>
    </nav>
  )
}

export function AdminNav() {
  return <AdminNavLinks pathname={usePathname()} />
}

/** Menu button and slide-in sidebar below the `lg` breakpoint. */
export function AdminMobileNav() {
  const [open, setOpen] = useState(false)
  const pathname = usePathname()
  const isClient = useIsClient()
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    closeRef.current?.focus()
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open menu"
        aria-expanded={open}
        className="grid size-10 shrink-0 place-items-center rounded-lg border border-line text-navy transition-colors hover:bg-navy-soft lg:hidden"
      >
        <Menu aria-hidden className="size-5" />
      </button>
      {isClient && createPortal(
        <AnimatePresence>
          {open ? (
            <div key="admin-menu" className="fixed inset-0 z-60 lg:hidden">
              <motion.div
                className="absolute inset-0 bg-navy-ink/50 backdrop-blur-sm"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setOpen(false)}
              />
              <motion.div
                role="dialog"
                aria-modal="true"
                aria-label="Admin menu"
                initial={{ x: '-100%' }}
                animate={{ x: 0 }}
                exit={{ x: '-100%' }}
                transition={{ type: 'spring', stiffness: 380, damping: 40 }}
                className="absolute inset-y-0 left-0 flex w-[min(18rem,86vw)] flex-col bg-surface shadow-lift"
              >
                <div className="flex h-18 shrink-0 items-center justify-between gap-3 border-b border-line px-5">
                  <AdminBrand />
                  <button
                    ref={closeRef}
                    type="button"
                    onClick={() => setOpen(false)}
                    aria-label="Close menu"
                    className="grid size-9 shrink-0 place-items-center rounded-lg text-navy hover:bg-navy-soft"
                  >
                    <X aria-hidden className="size-5" />
                  </button>
                </div>
                <div className="flex-1 overflow-y-auto px-4 py-6">
                  <AdminNavLinks pathname={pathname} onNavigate={() => setOpen(false)} />
                </div>
              </motion.div>
            </div>
          ) : null}
        </AnimatePresence>,
        document.body,
      )}
    </>
  )
}

export function AdminUserMenu({ name, email }: { name: string; email: string }) {
  const [open, setOpen] = useState(false)
  const { signOut, pending, error } = useSignOut()
  const ref = useRef<HTMLDivElement>(null)
  const panelId = useId()
  const initial = name.trim().charAt(0).toUpperCase() || 'A'

  useEffect(() => {
    if (!open) return
    function onPointer(e: PointerEvent) {
      if (!ref.current?.contains(e.target as Node)) setOpen(false)
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls={panelId}
        className="flex items-center gap-3 rounded-xl py-1.5 pl-1.5 pr-2.5 transition-colors hover:bg-navy-soft"
      >
        <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full bg-gold font-display text-lg text-navy-ink ring-2 ring-gold-soft">{initial}</span>
        <span className="hidden text-left leading-tight sm:block">
          <span className="block max-w-40 truncate text-sm font-medium text-navy">{name}</span>
          <span className="block text-xs text-muted">Administrator</span>
        </span>
        <ChevronDown aria-hidden className={cn('hidden size-4 text-muted transition-transform duration-200 sm:block', open && 'rotate-180')} />
        <span className="sr-only sm:hidden">Account menu</span>
      </button>
      <AnimatePresence>
        {open ? (
          <motion.div
            id={panelId}
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98, transition: { duration: 0.12 } }}
            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
            style={{ transformOrigin: 'top right' }}
            className="absolute right-0 top-full z-50 mt-2 w-64 overflow-hidden rounded-xl border border-line bg-surface shadow-lift"
          >
            <div className="border-b border-line px-4 py-3.5">
              <p className="truncate text-sm font-medium text-navy">{name}</p>
              <p className="truncate text-xs text-muted">{email}</p>
            </div>
            <div className="p-1.5">
              <button
                type="button"
                onClick={signOut}
                disabled={pending}
                className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-ink/80 transition-colors hover:bg-crimson/5 hover:text-crimson disabled:opacity-60"
              >
                <LogOut aria-hidden className="size-4" />
                {pending ? 'Signing out…' : 'Sign out'}
              </button>
              {error && <p role="alert" className="px-3 pb-2 text-xs text-crimson">{error}</p>}
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  )
}
