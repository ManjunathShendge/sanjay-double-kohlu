'use client'

import { AnimatePresence, motion } from 'framer-motion'
import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'

import { buttonClasses } from '@/components/ui/button'
import { useIsClient } from '@/hooks/use-is-client'
import { formatINRMinor } from '@/lib/utils/format'

import { CART_MAX_QUANTITY } from '../model'
import { useCart } from './cart-provider'

/**
 * Slide-in cart that opens from the header and after an item is added, so
 * customers can review the cart and head to checkout without leaving the page.
 * It renders into <body>: the header's backdrop blur would otherwise trap it.
 */
export function CartDrawer() {
  const { isOpen, closeCart, lines, count, subtotalMinor, isHydrated, setQuantity, removeItem } = useCart()
  const closeRef = useRef<HTMLButtonElement>(null)
  const isClient = useIsClient()
  const hasUnavailable = lines.some((line) => !line.available)

  useEffect(() => {
    if (!isOpen) return
    closeRef.current?.focus()
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') closeCart()
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', onKey)
    }
  }, [isOpen, closeCart])

  if (!isClient) return null

  return createPortal(
    <AnimatePresence>
      {isOpen ? (
        <div key="cart-drawer" className="fixed inset-0 z-60">
          <motion.div
            className="absolute inset-0 bg-navy-ink/60 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeCart}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="cart-drawer-title"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 380, damping: 40 }}
            className="absolute inset-y-0 right-0 flex h-dvh w-[min(28rem,92vw)] flex-col bg-ivory shadow-lift"
          >
            <div className="flex shrink-0 items-center justify-between gap-3 border-b border-line px-5 py-4">
              <div className="flex items-baseline gap-3">
                <h2 id="cart-drawer-title" className="font-display text-3xl text-navy">Your cart</h2>
                {count > 0 && <span className="text-sm text-muted">{count} {count === 1 ? 'item' : 'items'}</span>}
              </div>
              <button
                ref={closeRef}
                type="button"
                onClick={closeCart}
                aria-label="Close cart"
                className="grid size-10 shrink-0 place-items-center rounded-full border border-line text-navy transition-colors hover:border-gold hover:bg-gold hover:text-navy-ink"
              >
                <X aria-hidden className="size-5" />
              </button>
            </div>

            {!isHydrated ? (
              <p role="status" className="px-5 py-10 text-sm text-muted">Restoring your cart…</p>
            ) : lines.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
                <div className="grid size-16 place-items-center rounded-full border border-line bg-surface text-navy">
                  <ShoppingBag aria-hidden className="size-7" />
                </div>
                <p className="mt-6 font-display text-3xl text-navy">Your cart is empty</p>
                <p className="mt-2 text-sm text-muted">Explore the collection and add a pack to get started.</p>
                <Link href="/collections/all" onClick={closeCart} className={buttonClasses('navy', 'md', 'mt-6')}>Shop All</Link>
              </div>
            ) : (
              <>
                {/* Only the item list scrolls, so the summary and checkout stay in reach. */}
                <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5">
                  {hasUnavailable && (
                    <div role="alert" className="mt-4 border-l-4 border-gold bg-parchment px-4 py-3 text-xs text-navy">
                      Some items are unavailable. Remove them before checking out.
                    </div>
                  )}
                  <ul className="divide-y divide-line">
                    {lines.map((line) => (
                      <li key={line.sku} className="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-4 py-4">
                        <div className="relative aspect-4/5 overflow-hidden rounded-card bg-parchment">
                          {line.image ? (
                            <Image src={line.image.src} alt={line.image.alt} fill sizes="72px" className="object-cover" />
                          ) : (
                            <div className="flex size-full items-center justify-center p-1 text-center text-micro text-navy">No image</div>
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              {line.available && line.product ? (
                                <>
                                  <Link href={`/products/${line.product.slug}`} onClick={closeCart} className="font-display text-lg leading-tight text-navy hover:text-gold-ink">
                                    {line.product.name}
                                  </Link>
                                  <p className="mt-0.5 text-xs text-muted">{line.variant?.label}</p>
                                </>
                              ) : (
                                <>
                                  <p className="font-display text-lg text-navy">Unavailable item</p>
                                  <p className="mt-0.5 break-all text-xs text-muted">SKU: {line.sku}</p>
                                </>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => removeItem(line.sku)}
                              aria-label={`Remove ${line.product?.name ?? line.sku} from cart`}
                              className="grid size-9 shrink-0 place-items-center rounded-full text-muted transition-colors hover:bg-navy-soft hover:text-crimson"
                            >
                              <Trash2 aria-hidden className="size-4" />
                            </button>
                          </div>
                          {line.available && (
                            <div className="mt-3 flex items-center justify-between gap-3">
                              <div role="group" aria-label={`Quantity for ${line.product?.name}`} className="flex h-9 items-center border border-line bg-surface">
                                <button type="button" aria-label={`Decrease quantity for ${line.product?.name}`} disabled={line.quantity === 1} onClick={() => setQuantity(line.sku, line.quantity - 1)} className="grid size-9 place-items-center text-navy disabled:opacity-30"><Minus aria-hidden className="size-3.5" /></button>
                                <output aria-live="polite" className="min-w-7 text-center text-sm text-navy">{line.quantity}</output>
                                <button type="button" aria-label={`Increase quantity for ${line.product?.name}`} disabled={line.quantity >= CART_MAX_QUANTITY} onClick={() => setQuantity(line.sku, line.quantity + 1)} className="grid size-9 place-items-center text-navy disabled:opacity-30"><Plus aria-hidden className="size-3.5" /></button>
                              </div>
                              <p className="text-sm font-medium text-navy">{formatINRMinor(line.lineTotalMinor)}</p>
                            </div>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="shrink-0 border-t border-line bg-surface px-5 py-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted">Subtotal</span>
                    <span className="font-display text-2xl text-navy">{formatINRMinor(subtotalMinor)}</span>
                  </div>
                  <p className="mt-1 text-xs text-muted">Delivery and taxes are calculated at checkout.</p>
                  {hasUnavailable ? (
                    <button type="button" disabled className="mt-4 inline-flex h-14 w-full items-center justify-center rounded-btn bg-line px-6 text-label font-medium uppercase tracking-[0.18em] text-muted">Remove unavailable items first</button>
                  ) : (
                    <Link href="/checkout" onClick={closeCart} className={buttonClasses('navy', 'lg', 'mt-4 w-full')}>Checkout</Link>
                  )}
                  <div className="mt-3 flex items-center justify-between text-sm">
                    <button type="button" onClick={closeCart} className="min-h-11 text-muted underline underline-offset-4 hover:text-navy">Continue shopping</button>
                    <Link href="/cart" onClick={closeCart} className="min-h-11 content-center text-navy underline underline-offset-4 hover:text-gold-ink">View full cart</Link>
                  </div>
                </div>
              </>
            )}
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>,
    document.body,
  )
}
