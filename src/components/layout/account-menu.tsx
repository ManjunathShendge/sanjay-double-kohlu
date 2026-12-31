'use client'

import { AnimatePresence, motion } from 'framer-motion'
import { ChevronDown, ChevronRight, CircleHelp, LogOut, Package, User } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useId, useRef, useState } from 'react'

import { getAuthConfig } from '@/lib/auth/config'
import { useSignOut } from '@/features/auth/components/use-sign-out'
import { getBrowserAuth } from '@/lib/auth/client'
import { cn } from '@/lib/utils/format'

interface Viewer {
  name: string
  email: string
}

/**
 * Who is signed in, for the menu's labels only. The storefront is prerendered, so
 * this is read in the browser; protected pages still check the session on the server.
 */
function useViewer() {
  const [viewer, setViewer] = useState<Viewer | null>(null)

  useEffect(() => {
    if (!getAuthConfig().ready) return
    const auth = getBrowserAuth().auth
    const { data } = auth.onAuthStateChange((_event, session) => {
      const user = session?.user
      setViewer(user
        ? { name: typeof user.user_metadata.full_name === 'string' ? user.user_metadata.full_name : 'Customer', email: user.email ?? '' }
        : null)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  return viewer
}

// Guests track an order by its number instead of opening the account page.
const links: Array<{ href: string; guestHref?: string; label: string; hint: string; icon: typeof User }> = [
  { href: '/account', label: 'My account', hint: 'Profile and sign-in details', icon: User },
  { href: '/account#orders', guestHref: '/track', label: 'Track my orders', hint: 'Order status and history', icon: Package },
  { href: '/pages/faqs', label: 'Help & FAQs', hint: 'Delivery, returns and more', icon: CircleHelp },
]

export function AccountMenu({ className }: { className?: string }) {
  const viewer = useViewer()
  const [open, setOpen] = useState(false)
  const { signOut, pending: signingOut } = useSignOut()
  const ref = useRef<HTMLDivElement>(null)
  const pointerType = useRef('')
  const closeTimer = useRef<number | undefined>(undefined)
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

  useEffect(() => () => window.clearTimeout(closeTimer.current), [])

  // Mouse users get a hover menu; touch and keyboard users toggle it with a tap or Enter.
  function onEnter(e: React.PointerEvent) {
    if (e.pointerType !== 'mouse') return
    window.clearTimeout(closeTimer.current)
    setOpen(true)
  }
  function onLeave(e: React.PointerEvent) {
    if (e.pointerType !== 'mouse') return
    closeTimer.current = window.setTimeout(() => setOpen(false), 160)
  }
  function onClick() {
    if (pointerType.current === 'mouse') setOpen(true)
    else setOpen((o) => !o)
    pointerType.current = ''
  }

  const close = () => setOpen(false)

  return (
    <div ref={ref} onPointerEnter={onEnter} onPointerLeave={onLeave} className={cn('relative', className)}>
      <button
        type="button"
        onPointerDown={(e) => { pointerType.current = e.pointerType }}
        onClick={onClick}
        aria-expanded={open}
        aria-controls={panelId}
        className={cn(
          'flex h-10 shrink-0 items-center gap-2 rounded-full px-2.5 text-sm font-medium text-navy transition-colors hover:bg-navy-soft xl:px-3',
          open && 'bg-navy-soft',
        )}
      >
        <User aria-hidden className="size-5" />
        <span className="hidden xl:inline">Account</span>
        <span className="sr-only xl:hidden">Account</span>
        <ChevronDown aria-hidden className={cn('hidden size-3.5 transition-transform duration-300 ease-luxe xl:block', open && 'rotate-180')} />
      </button>

      <AnimatePresence>
        {open ? (
          <motion.div
            id={panelId}
            initial={{ opacity: 0, y: -10, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98, transition: { duration: 0.15 } }}
            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
            style={{ transformOrigin: 'top right' }}
            // The top padding is an invisible bridge, so the pointer can cross the gap without closing the menu.
            className="absolute right-0 top-full z-50 w-78 pt-3"
          >
            <span aria-hidden className="absolute right-6 top-1.5 size-3 rotate-45 bg-navy" />
            <div className="relative overflow-hidden rounded-card bg-surface shadow-lift ring-1 ring-navy/10">
              <div className="relative overflow-hidden bg-navy px-5 pb-5 pt-4.5 text-white">
                <span aria-hidden className="pointer-events-none absolute -right-10 -top-16 size-40 rounded-full bg-gold/25 blur-3xl" />
                <span aria-hidden className="absolute inset-x-5 bottom-0 h-px bg-linear-to-r from-transparent via-gold/60 to-transparent" />
                {viewer ? (
                  <div className="relative flex items-center gap-3.5">
                    <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-full bg-gold font-display text-xl text-navy-ink ring-2 ring-gold-light/40">
                      {viewer.name.trim().charAt(0).toUpperCase() || 'C'}
                    </span>
                    <div className="min-w-0">
                      <p className="text-micro uppercase tracking-[0.24em] text-gold-light">Welcome back</p>
                      <p className="truncate font-display text-xl leading-tight">{viewer.name}</p>
                      <p className="truncate text-xs text-white/60">{viewer.email}</p>
                    </div>
                  </div>
                ) : (
                  <div className="relative">
                    <p className="text-micro uppercase tracking-[0.24em] text-gold-light">Welcome</p>
                    <p className="mt-1 font-display text-2xl leading-tight">Your Kohlu account</p>
                    <p className="mt-1 text-xs leading-relaxed text-white/65">Track orders and check out faster.</p>
                    <div className="mt-4 grid grid-cols-2 gap-2">
                      <Link
                        href="/login"
                        onClick={close}
                        className="flex h-10 items-center justify-center whitespace-nowrap rounded-btn bg-gold text-eyebrow font-medium uppercase tracking-[0.16em] text-navy-ink transition-colors hover:bg-gold-light"
                      >
                        Sign in
                      </Link>
                      <Link
                        href="/register"
                        onClick={close}
                        className="flex h-10 items-center justify-center whitespace-nowrap rounded-btn border border-white/30 text-eyebrow font-medium uppercase tracking-[0.16em] text-white transition-colors hover:border-gold-light hover:text-gold-light"
                      >
                        Register
                      </Link>
                    </div>
                  </div>
                )}
              </div>

              <ul className="p-2">
                {links.map(({ href, guestHref, label, hint, icon: Icon }, i) => (
                  <motion.li
                    key={href}
                    initial={{ opacity: 0, x: -6 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.05 + i * 0.04, duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <Link
                      href={viewer ? href : guestHref ?? href}
                      onClick={close}
                      className="group flex items-center gap-3.5 rounded-card px-3 py-2.5 transition-colors duration-300 hover:bg-parchment/70"
                    >
                      <span className="grid size-9 shrink-0 place-items-center rounded-full border border-line bg-ivory text-gold-ink transition-colors duration-300 group-hover:border-gold group-hover:bg-gold group-hover:text-navy-ink">
                        <Icon aria-hidden className="size-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block whitespace-nowrap text-sm font-medium text-navy">{label}</span>
                        <span className="block truncate text-xs text-muted">{hint}</span>
                      </span>
                      <ChevronRight aria-hidden className="size-4 shrink-0 -translate-x-1 text-gold opacity-0 transition-all duration-300 ease-luxe group-hover:translate-x-0 group-hover:opacity-100" />
                    </Link>
                  </motion.li>
                ))}
              </ul>

              {viewer && (
                <div className="border-t border-line px-2 py-2">
                  <button
                    type="button"
                    onClick={signOut}
                    disabled={signingOut}
                    className="flex w-full items-center gap-3.5 rounded-card px-3 py-2.5 text-sm text-muted transition-colors hover:bg-parchment/70 hover:text-crimson disabled:opacity-60"
                  >
                    <span className="grid size-9 place-items-center"><LogOut aria-hidden className="size-4" /></span>
                    {signingOut ? 'Signing out…' : 'Sign out'}
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  )
}
