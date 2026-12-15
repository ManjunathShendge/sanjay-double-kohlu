'use client'

import { AnimatePresence, motion, useMotionValueEvent, useScroll } from 'framer-motion'
import { ChevronDown, ChevronRight, Info, LayoutGrid, Mail, MapPin, Menu, Package, Search, ShoppingBag, User, X } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

import { CartDrawer } from '@/features/cart/components/cart-drawer'
import { useCart } from '@/features/cart/components/cart-provider'
import { useIsClient } from '@/hooks/use-is-client'
import { cn } from '@/lib/utils/format'

import { AccountMenu } from './account-menu'
import { Logo } from './logo'

interface NavLink {
  label: string
  href: string
}

const pageLinks: NavLink[] = [
  { label: 'About Us', href: '/pages/our-story' },
  { label: 'Our Locations', href: '/pages/locations' },
  { label: 'Contact Us', href: '/pages/contact' },
]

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
      {/* Both rows run the full width of the screen with the same side padding.
          Phones and tablets: menu, logo and company name on the left; search and cart on the right.
          Desktop: logo and company name, a search bar (an icon below 1280px), then the account actions. */}
      <div
        className={cn(
          'flex items-center gap-2 px-5 transition-[padding] duration-500 sm:px-8 lg:gap-8 lg:px-8 xl:px-14 2xl:px-20',
          scrolled ? 'py-2' : 'py-3 lg:py-4',
        )}
      >
        <div className="-ml-2 shrink-0 lg:hidden">
          <IconButton label="Open menu" expanded={menuOpen} onClick={() => setMenuOpen(true)}>
            <Menu aria-hidden className="size-5.5" />
          </IconButton>
        </div>

        <Logo withName className="min-w-0 lg:shrink-0" />

        <SearchForm className="hidden min-w-0 max-w-sm flex-1 xl:mx-auto xl:flex" />

        <nav aria-label="Account" className="-mr-2 ml-auto flex shrink-0 items-center lg:mr-0">
          <span className="xl:hidden lg:mr-2">
            <IconButton label={searchOpen ? 'Close search' : 'Search'} expanded={searchOpen} onClick={() => setSearchOpen((o) => !o)}>
              {searchOpen ? <X aria-hidden className="size-5" /> : <Search aria-hidden className="size-5" />}
            </IconButton>
          </span>
          <ul className="mr-3 hidden items-center gap-6 lg:flex xl:mr-4 xl:gap-7">
            {pageLinks.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="relative block whitespace-nowrap py-2 text-sm font-medium text-navy after:absolute after:inset-x-0 after:bottom-1 after:h-px after:origin-right after:scale-x-0 after:bg-gold after:transition-transform after:duration-500 after:ease-luxe hover:text-gold-ink hover:after:origin-left hover:after:scale-x-100"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
          <span aria-hidden className="mr-2 hidden h-6 w-px bg-line lg:block" />
          <AccountMenu className="hidden sm:block" />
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
            className="overflow-hidden xl:hidden"
          >
            <SearchForm className="flex px-4 pb-4 sm:px-6 lg:mx-auto lg:max-w-xl" autoFocus />
          </motion.div>
        ) : null}
      </AnimatePresence>

      <div className="hidden border-t border-line/70 lg:block">
        {/* Full width: the links spread evenly from the categories button to the right edge. */}
        <div className="flex items-center gap-8 px-8 xl:gap-12 xl:px-14 2xl:px-20">
          <CategoriesMenu categories={categories} />
          <nav aria-label="Main" className="no-scrollbar min-w-0 flex-1 overflow-x-auto">
            <ul className="flex items-center justify-between gap-5 text-eyebrow font-medium uppercase tracking-[0.18em] text-ink xl:gap-7 xl:text-eyebrow xl:tracking-[0.2em]">
              {navLinks.map((link, i) => (
                // The last few links wait for wide screens; they stay in the drawer and footer.
                <li key={link.label} className={cn('shrink-0', i >= 6 && 'hidden xl:block')}>
                  <Link
                    href={link.href}
                    className="relative block whitespace-nowrap py-3.5 after:absolute after:inset-x-0 after:bottom-2.5 after:h-0.5 after:origin-left after:scale-x-0 after:bg-gold after:transition-transform after:duration-500 hover:text-navy hover:after:scale-x-100"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </div>

      <CartDrawer />
      <MobileMenu open={menuOpen} onClose={() => setMenuOpen(false)} navLinks={navLinks} categories={categories} />
    </header>
  )
}

function SearchForm({ className, autoFocus }: { className?: string; autoFocus?: boolean }) {
  const id = useId()
  return (
    <form role="search" action="/collections/all" method="get" className={cn('relative', className)}>
      <label htmlFor={id} className="sr-only">
        Search products
      </label>
      <input
        id={id}
        name="q"
        type="search"
        autoFocus={autoFocus}
        placeholder="Search oils…"
        className="h-11 w-full min-w-0 rounded-full border border-line bg-surface/70 pl-5 pr-12 text-sm font-light text-ink placeholder:text-muted focus:border-gold focus:outline-none"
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

function IconButton({
  label,
  expanded,
  onClick,
  children,
}: {
  label: string
  expanded: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-expanded={expanded}
      className="grid size-10 shrink-0 place-items-center rounded-full text-navy transition-colors hover:bg-navy-soft"
    >
      {children}
    </button>
  )
}

function CartAction() {
  const { count, isOpen, openCart } = useCart()
  return (
    <button
      type="button"
      onClick={openCart}
      aria-haspopup="dialog"
      aria-expanded={isOpen}
      aria-label={`Cart, ${count} ${count === 1 ? 'item' : 'items'}`}
      className="relative flex h-10 shrink-0 items-center gap-2 rounded-full px-2.5 text-sm font-medium text-navy hover:bg-navy-soft xl:px-3"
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
            className="absolute -top-0.5 left-5.5 grid h-5 min-w-5 place-items-center rounded-full bg-gold px-1 text-eyebrow font-semibold text-navy-ink"
          >
            {count}
          </motion.span>
        ) : null}
      </AnimatePresence>
    </button>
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
    <div ref={ref} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls={panelId}
        className="my-2 flex h-10 items-center gap-2 whitespace-nowrap rounded-btn bg-navy px-4 text-eyebrow font-medium uppercase tracking-[0.18em] text-white transition-colors hover:bg-navy-deep"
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
                    className="flex items-center justify-between gap-3 rounded-btn px-3 py-2.5 font-display text-lg text-navy transition-colors hover:bg-parchment hover:text-gold-ink"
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

/**
 * Slide-in drawer for phones and tablets. It renders into <body> through a portal:
 * the header's backdrop blur makes the header the containing block for fixed
 * children, so a drawer left inside it would be squeezed into the header bar.
 */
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
  const isClient = useIsClient()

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

  if (!isClient) return null

  return createPortal(
    <AnimatePresence>
      {open ? (
        <div key="mobile-menu" className="fixed inset-0 z-60 lg:hidden">
          <motion.div
            className="absolute inset-0 bg-navy-ink/60 backdrop-blur-sm"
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
            transition={{ type: 'spring', stiffness: 380, damping: 40 }}
            className="absolute inset-y-0 left-0 flex h-dvh w-[min(24rem,88vw)] flex-col bg-ivory shadow-lift"
          >
            <div className="flex shrink-0 items-center justify-between gap-3 border-b border-line px-5 py-3">
              <Logo className="min-w-0" />
              <button
                ref={closeRef}
                type="button"
                onClick={onClose}
                aria-label="Close menu"
                className="grid size-10 shrink-0 place-items-center rounded-full border border-line text-navy transition-colors hover:border-gold hover:bg-gold hover:text-navy-ink"
              >
                <X aria-hidden className="size-5" />
              </button>
            </div>

            {/* Only the middle scrolls, so the header and account buttons stay put. */}
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-8 pt-5">
              <SearchForm className="flex" />

              <nav aria-label="Main" className="mt-4">
                <ul className="flex flex-col">
                  {navLinks.map((link, i) => (
                    <motion.li
                      key={link.label}
                      initial={{ opacity: 0, x: -16 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.08 + i * 0.035, duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                    >
                      <Link
                        href={link.href}
                        onClick={onClose}
                        className="flex items-center justify-between gap-3 border-b border-line/70 py-3.5 font-display text-[1.35rem] leading-tight text-navy transition-colors hover:text-gold-ink"
                      >
                        {link.label}
                        <ChevronRight aria-hidden className="size-4 shrink-0 text-gold" />
                      </Link>
                    </motion.li>
                  ))}
                </ul>
              </nav>

              <Link href="/pages/locations" onClick={onClose}
                className="mt-5 flex min-h-13 items-center gap-3 rounded-btn border border-line bg-surface px-4 py-3 text-sm font-medium text-navy transition-colors hover:border-gold hover:bg-gold-soft">
                <MapPin aria-hidden className="size-5 text-gold-ink" strokeWidth={1.5} />
                Our Locations
                <ChevronRight aria-hidden className="ml-auto size-4" />
              </Link>

              <p className="mb-3 mt-8 text-micro font-medium uppercase tracking-[0.28em] text-gold-ink">Categories</p>
              <ul className="grid grid-cols-2 gap-2">
                {categories.map((c) => (
                  <li key={c.name}>
                    <Link
                      href={c.href}
                      onClick={onClose}
                      className="flex h-full items-center rounded-btn border border-line bg-surface px-3 py-2.5 text-label leading-snug text-ink transition-colors hover:border-gold"
                    >
                      {c.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="grid shrink-0 grid-cols-2 gap-2 border-t border-line bg-surface px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
              <Link
                href="/account"
                onClick={onClose}
                className="flex items-center justify-center gap-2 rounded-btn border border-navy py-3 text-eyebrow font-medium uppercase tracking-[0.2em] text-navy"
              >
                <User aria-hidden className="size-4" /> Account
              </Link>
              <Link
                href="/account#orders"
                onClick={onClose}
                className="flex items-center justify-center gap-2 rounded-btn border border-line py-3 text-eyebrow font-medium uppercase tracking-[0.2em] text-navy"
              >
                <Package aria-hidden className="size-4" /> Track Order
              </Link>
              <Link
                href="/pages/our-story"
                onClick={onClose}
                className="flex items-center justify-center gap-2 rounded-btn border border-line py-3 text-eyebrow font-medium uppercase tracking-[0.2em] text-navy"
              >
                <Info aria-hidden className="size-4" /> About Us
              </Link>
              <Link
                href="/pages/contact"
                onClick={onClose}
                className="flex items-center justify-center gap-2 rounded-btn border border-line py-3 text-eyebrow font-medium uppercase tracking-[0.2em] text-navy"
              >
                <Mail aria-hidden className="size-4" /> Contact
              </Link>
            </div>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>,
    document.body,
  )
}
