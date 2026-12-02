'use client'

import { AnimatePresence, motion, useMotionValueEvent, useScroll } from 'framer-motion'
import { ChevronDown, Heart, LayoutGrid, Menu, Search, ShoppingBag, User, X } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useId, useRef, useState } from 'react'

import { useCart } from '@/features/cart/components/cart-provider'
import { cn } from '@/lib/utils/format'

import { Logo } from './logo'

interface NavLink {
  label: string
  href: string
}

interface CategoryLink {
  name: string
  href: string
  count: number
}

export function SiteHeader({ navLinks, categories }: { navLinks: NavLink[]; categories: CategoryLink[] }) {
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const { scrollY } = useScroll()

  useMotionValueEvent(scrollY, 'change', (y) => setScrolled(y > 12))

  return (
    <header
      className={cn(
        'sticky top-0 z-40 border-b bg-ivory/90 backdrop-blur-xl transition-[box-shadow,border-color] duration-500',
        scrolled ? 'border-line shadow-[0_10px_30px_-20px_rgb(11_20_56/0.35)]' : 'border-transparent',
      )}
    >
      <div
        className={cn(
          'mx-auto flex max-w-340 items-center gap-4 px-6 transition-[padding] duration-500 lg:px-10',
          scrolled ? 'py-2.5' : 'py-4',
        )}
      >
        <button
          type="button"
          onClick={() => setMenuOpen(true)}
          aria-label="Open menu"
          aria-expanded={menuOpen}
          className="-ml-2 grid size-10 place-items-center rounded-full text-navy lg:hidden"
        >
          <Menu aria-hidden className="size-6" />
        </button>

        <Logo />

        <SearchForm className="mx-auto hidden w-full max-w-xl lg:flex" />

        <nav aria-label="Account" className="ml-auto flex items-center gap-1 lg:ml-0">
          <button
            type="button"
            onClick={() => setSearchOpen((o) => !o)}
            aria-label={searchOpen ? 'Close search' : 'Search'}
            aria-expanded={searchOpen}
            className="grid size-10 place-items-center rounded-full text-navy hover:bg-navy-soft lg:hidden"
          >
            {searchOpen ? <X aria-hidden className="size-5" /> : <Search aria-hidden className="size-5" />}
          </button>
          <HeaderAction href="/account" label="Account" icon={<User aria-hidden className="size-5" />} className="hidden sm:flex" />
          <HeaderAction href="/account/wishlist" label="Wishlist" icon={<Heart aria-hidden className="size-5" />} className="hidden sm:flex" />
          <CartAction />
        </nav>
      </div>

      <AnimatePresence initial={false}>
        {searchOpen ? (
          <motion.div
            key="mobile-search"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="overflow-hidden lg:hidden"
          >
            <SearchForm className="flex px-6 pb-4" autoFocus />
          </motion.div>
        ) : null}
      </AnimatePresence>

      <div className="hidden border-t border-line/70 lg:block">
        <div className="mx-auto flex max-w-340 items-center gap-8 px-10">
          <CategoriesMenu categories={categories} />
          <nav aria-label="Main">
            <ul className="flex items-center gap-7 text-[0.68rem] font-medium uppercase tracking-[0.2em] text-ink">
              {navLinks.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="relative block py-3.5 after:absolute after:inset-x-0 after:bottom-2.5 after:h-0.5 after:origin-left after:scale-x-0 after:bg-gold after:transition-transform after:duration-500 hover:text-navy hover:after:scale-x-100"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </div>

      <MobileMenu open={menuOpen} onClose={() => setMenuOpen(false)} navLinks={navLinks} categories={categories} />
    </header>
  )
}

function SearchForm({ className, autoFocus }: { className?: string; autoFocus?: boolean }) {
  const id = useId()
  return (
    <form role="search" action="/search" method="get" className={cn('relative', className)}>
      <label htmlFor={id} className="sr-only">
        Search products
      </label>
      <input
        id={id}
        name="q"
        type="search"
        autoFocus={autoFocus}
        placeholder="Search mustard oil, ghee, tins…"
        className="h-11 w-full rounded-full border border-line bg-surface/70 pl-5 pr-12 text-sm font-light text-ink placeholder:text-muted focus:border-gold focus:outline-none"
      />
      <button
        type="submit"
        aria-label="Search"
        className="absolute right-1.5 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-full bg-navy text-white transition-colors hover:bg-gold hover:text-navy-ink"
      >
        <Search aria-hidden className="size-4" />
      </button>
    </form>
  )
}

function HeaderAction({
  href,
  label,
  icon,
  className,
}: {
  href: string
  label: string
  icon: React.ReactNode
  className?: string
}) {
  return (
    <Link
      href={href}
      className={cn(
        'flex h-10 items-center gap-2 rounded-full px-3 text-sm font-medium text-navy hover:bg-navy-soft',
        className,
      )}
    >
      {icon}
      <span className="hidden xl:inline">{label}</span>
      <span className="sr-only xl:hidden">{label}</span>
    </Link>
  )
}

function CartAction() {
  const { count } = useCart()
  return (
    <Link
      href="/cart"
      aria-label={`Cart, ${count} ${count === 1 ? 'item' : 'items'}`}
      className="relative flex h-10 items-center gap-2 rounded-full px-3 text-sm font-medium text-navy hover:bg-navy-soft"
    >
      <ShoppingBag aria-hidden className="size-5" />
      <span aria-hidden className="hidden xl:inline">
        Cart
      </span>
      <AnimatePresence initial={false}>
        {count > 0 ? (
        <motion.span
          key={count}
          aria-hidden
          initial={{ scale: 0.4 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', stiffness: 600, damping: 14 }}
          className="absolute -top-0.5 left-6 grid h-5 min-w-5 place-items-center rounded-full bg-gold px-1 text-[0.65rem] font-semibold text-navy-ink"
        >
          {count}
        </motion.span>
        ) : null}
      </AnimatePresence>
    </Link>
  )
}

function CategoriesMenu({ categories }: { categories: CategoryLink[] }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const panelId = useId()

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
        className="my-2 flex h-10 items-center gap-2 rounded-btn bg-navy px-4 text-[0.68rem] font-medium uppercase tracking-[0.2em] text-white transition-colors hover:bg-navy-deep"
      >
        <LayoutGrid aria-hidden className="size-4" />
        Browse Categories
        <ChevronDown aria-hidden className={cn('size-4 transition-transform duration-200', open && 'rotate-180')} />
      </button>
      <AnimatePresence>
        {open ? (
          <motion.div
            id={panelId}
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18 }}
            className="absolute left-0 top-full z-50 mt-1 w-120 rounded-card border border-line bg-surface p-3 shadow-lift"
          >
            <ul className="grid grid-cols-2 gap-1">
              {categories.map((c) => (
                <li key={c.name}>
                  <Link
                    href={c.href}
                    onClick={() => setOpen(false)}
                    className="flex items-center justify-between rounded-btn px-3 py-2.5 font-display text-lg text-navy transition-colors hover:bg-parchment hover:text-gold-ink"
                  >
                    {c.name}
                    <span className="text-xs text-muted">{c.count}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  )
}

function MobileMenu({
  open,
  onClose,
  navLinks,
  categories,
}: {
  open: boolean
  onClose: () => void
  navLinks: NavLink[]
  categories: CategoryLink[]
}) {
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    closeRef.current?.focus()
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', onKey)
    }
  }, [open, onClose])

  return (
    <AnimatePresence>
      {open ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <motion.div
            className="absolute inset-0 bg-navy-ink/60"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Menu"
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{ type: 'spring', stiffness: 380, damping: 38 }}
            className="absolute inset-y-0 left-0 flex w-[min(22rem,88vw)] flex-col overflow-y-auto bg-ivory"
          >
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <Logo />
              <button
                ref={closeRef}
                type="button"
                onClick={onClose}
                aria-label="Close menu"
                className="grid size-10 place-items-center rounded-full text-navy hover:bg-navy-soft"
              >
                <X aria-hidden className="size-5" />
              </button>
            </div>
            <nav aria-label="Main" className="px-5 py-4">
              <ul className="flex flex-col">
                {navLinks.map((link) => (
                  <li key={link.label}>
                    <Link href={link.href} onClick={onClose} className="block border-b border-line/70 py-3.5 font-display text-xl text-navy">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
              <p className="mb-2 mt-6 text-[0.65rem] font-medium uppercase tracking-[0.28em] text-gold-ink">Categories</p>
              <ul className="grid grid-cols-2 gap-2">
                {categories.map((c) => (
                  <li key={c.name}>
                    <Link href={c.href} onClick={onClose} className="block rounded-btn bg-surface px-3 py-2.5 text-sm text-ink">
                      {c.name}
                    </Link>
                  </li>
                ))}
              </ul>
              <div className="mt-6 flex gap-2">
                <Link href="/account" onClick={onClose} className="flex flex-1 items-center justify-center gap-2 rounded-btn border border-navy py-2.5 text-[0.68rem] font-medium uppercase tracking-[0.2em] text-navy">
                  <User aria-hidden className="size-4" /> Account
                </Link>
                <Link href="/account/wishlist" onClick={onClose} className="flex flex-1 items-center justify-center gap-2 rounded-btn border border-navy py-2.5 text-[0.68rem] font-medium uppercase tracking-[0.2em] text-navy">
                  <Heart aria-hidden className="size-4" /> Wishlist
                </Link>
              </div>
            </nav>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  )
}
