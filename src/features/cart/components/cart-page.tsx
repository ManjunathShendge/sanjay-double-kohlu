'use client'

import { Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { useState } from 'react'

import { Container } from '@/components/ui/container'
import { ButtonLink, buttonClasses } from '@/components/ui/button'
import { CouponField, OfferRows, offerSavings, useCartQuote } from '@/features/promotions/components/coupon'
import { formatINRMinor } from '@/lib/utils/format'

import { useCart } from './cart-provider'

export function CartPage() {
  const { lines, count, subtotalMinor, isHydrated, setQuantity, removeItem, clear } = useCart()
  const { quote, pending } = useCartQuote()
  const savings = offerSavings(quote)
  const [feedback, setFeedback] = useState('')
  const hasUnavailable = lines.some((line) => !line.available)

  function updateQuantity(line: (typeof lines)[number], quantity: number) {
    setQuantity(line.sku, quantity)
    setFeedback(`${line.product?.name ?? 'Item'} quantity updated to ${quantity}.`)
  }

  function remove(line: (typeof lines)[number]) {
    removeItem(line.sku)
    setFeedback(`${line.product?.name ?? 'Item'} removed from cart.`)
  }

  function clearCart() {
    clear()
    setFeedback('Cart cleared.')
  }

  if (!isHydrated) {
    return <Container className="py-16"><p className="text-sm text-muted" role="status">Restoring your cart…</p></Container>
  }

  return (
    <Container className="py-10 md:py-16">
      <nav aria-label="Breadcrumb" className="text-xs uppercase tracking-[0.16em] text-muted">
        <Link href="/" className="hover:text-gold-ink">Home</Link>
        <span aria-hidden className="mx-2">/</span>
        <span className="text-navy">Cart</span>
      </nav>

      <div className="mt-5 flex items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.22em] text-gold-ink">Your selection</p>
          <h1 className="mt-2 font-display text-5xl text-navy md:text-6xl">Cart</h1>
        </div>
        {lines.length > 0 && <p className="pb-1 text-sm text-muted">{count} {count === 1 ? 'item' : 'items'}</p>}
      </div>

      {lines.length === 0 ? (
        <section className="mx-auto max-w-xl py-16 text-center md:py-24" aria-labelledby="empty-cart-title">
          <div className="mx-auto grid size-20 place-items-center rounded-full border border-line bg-surface text-navy">
            <ShoppingBag aria-hidden className="size-8" />
          </div>
          <h2 id="empty-cart-title" className="mt-7 font-display text-4xl text-navy">Your cart is empty</h2>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted">Explore the collection and add a pack to get started.</p>
          <ButtonLink href="/collections/all" variant="navy" size="lg" className="mt-7">Shop All</ButtonLink>
        </section>
      ) : (
        <div className="mt-9 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
          <section aria-label="Cart items" className="min-w-0">
            {hasUnavailable && (
              <div role="alert" className="mb-5 border-l-4 border-gold bg-parchment px-5 py-4 text-sm text-navy">
                One or more cart items are unavailable or unknown. Remove them before continuing to checkout.
              </div>
            )}
            <div className="divide-y divide-line border-y border-line">
              {lines.map((line) => (
                <article key={line.sku} className="grid grid-cols-[5.25rem_minmax(0,1fr)] gap-4 py-5 sm:grid-cols-[7rem_minmax(0,1fr)_auto] sm:gap-6">
                  <div className="relative aspect-4/5 overflow-hidden rounded-card bg-parchment">
                    {line.image ? (
                      <Image src={line.image.src} alt={line.image.alt} fill sizes="112px" className="object-cover" />
                    ) : (
                      <div className="flex size-full items-center justify-center p-3 text-center font-display text-lg text-navy">Image coming soon</div>
                    )}
                  </div>
                  <div className="min-w-0">
                    {line.available && line.product ? (
                      <>
                        <Link href={`/products/${line.product.slug}`} className="font-display text-xl leading-tight text-navy hover:text-gold-ink sm:text-2xl">
                          {line.product.name}
                        </Link>
                        <p className="mt-1 text-xs text-muted">{line.variant?.label}</p>
                        <p className="mt-3 text-sm font-medium text-ink">{formatINRMinor(line.unitPriceMinor)} <span className="text-xs font-normal text-muted">each</span></p>
                      </>
                    ) : (
                      <>
                        <p className="font-display text-xl text-navy">Unavailable item</p>
                        <p className="mt-1 break-all text-xs text-muted">SKU: {line.sku}</p>
                        <p className="mt-3 text-sm text-muted">{line.reason === 'inactive' ? 'This selected pack is inactive.' : 'This SKU is no longer in the catalog.'}</p>
                      </>
                    )}
                  </div>
                  <div className="col-span-2 flex items-end justify-between gap-4 sm:col-span-1 sm:min-w-52 sm:flex-col sm:items-end">
                    {line.available ? (
                      <div role="group" aria-label={`Quantity for ${line.product?.name}`} className="flex h-11 items-center border border-line bg-surface">
                        <button type="button" aria-label={`Decrease quantity for ${line.product?.name}`} disabled={line.quantity === 1} onClick={() => updateQuantity(line, line.quantity - 1)} className="grid size-11 place-items-center text-navy disabled:opacity-30"><Minus aria-hidden className="size-4" /></button>
                        <output aria-live="polite" className="min-w-9 text-center text-sm text-navy">{line.quantity}</output>
                        <button type="button" aria-label={`Increase quantity for ${line.product?.name}`} disabled={line.quantity === 99} onClick={() => updateQuantity(line, line.quantity + 1)} className="grid size-11 place-items-center text-navy disabled:opacity-30"><Plus aria-hidden className="size-4" /></button>
                      </div>
                    ) : <div />}
                    <div className="text-right">
                      {line.available && <p className="text-sm font-medium text-navy">{formatINRMinor(line.lineTotalMinor)}</p>}
                      <button type="button" onClick={() => remove(line)} className="mt-2 inline-flex min-h-11 items-center gap-1.5 text-xs text-muted hover:text-crimson" aria-label={`Remove ${line.product?.name ?? line.sku} from cart`}>
                        <Trash2 aria-hidden className="size-4" /> Remove
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
            <button type="button" onClick={clearCart} className="mt-4 inline-flex min-h-11 items-center text-sm text-muted underline underline-offset-4 hover:text-navy">Clear cart</button>
          </section>

          <aside aria-labelledby="summary-title" className="rounded-card border border-line bg-surface p-6 lg:sticky lg:top-28">
            <h2 id="summary-title" className="font-display text-3xl text-navy">Order summary</h2>
            <div className="mt-5 flex items-center justify-between border-t border-line pt-5">
              <span className="text-sm text-muted">Merchandise subtotal</span>
              <span className="font-display text-2xl text-navy">{formatINRMinor(subtotalMinor)}</span>
            </div>
            {savings > 0 && (
              <dl className="mt-3 space-y-2 text-sm">
                <OfferRows deductions={quote?.deductions} />
                <div className="flex items-center justify-between border-t border-line pt-3">
                  <dt className="text-muted">After offers</dt><dd className="font-medium text-navy">{formatINRMinor(subtotalMinor - savings)}</dd>
                </div>
              </dl>
            )}
            <CouponField quote={quote} pending={pending} />
            <p className="mt-4 text-xs leading-relaxed text-muted">Delivery charges, taxes and final payable charges are not yet confirmed.</p>
            {hasUnavailable ? (
              <button type="button" disabled className="mt-6 inline-flex h-14 w-full items-center justify-center rounded-btn bg-line px-6 text-label font-medium uppercase tracking-[0.18em] text-muted">Remove unavailable items first</button>
            ) : (
              <Link href="/checkout" className={buttonClasses('navy', 'lg', 'mt-6 w-full')}>Continue to checkout</Link>
            )}
            <ButtonLink href="/collections/all" variant="outline" className="mt-3 w-full">Continue shopping</ButtonLink>
          </aside>
        </div>
      )}
      <p aria-live="polite" className="sr-only">{feedback}</p>
    </Container>
  )
}
