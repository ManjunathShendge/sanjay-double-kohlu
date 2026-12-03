'use client'

import { Check, PackageCheck } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'

import { Container } from '@/components/ui/container'
import { ButtonLink } from '@/components/ui/button'
import { useCart } from '@/features/cart/components/cart-provider'
import { formatINRMinor } from '@/lib/utils/format'

export function OrderConfirmationPage() {
  const { preview } = useCart()

  if (!preview) {
    return (
      <Container className="py-16 text-center">
        <div className="mx-auto grid size-16 place-items-center rounded-full border border-line bg-surface text-navy">
          <PackageCheck aria-hidden className="size-7" />
        </div>
        <p className="mt-6 text-xs uppercase tracking-[0.22em] text-gold-ink">Preview unavailable</p>
        <h1 className="mt-3 font-display text-4xl text-navy md:text-5xl">No confirmation preview is available</h1>
        <p className="mx-auto mt-4 max-w-lg text-sm leading-relaxed text-muted">Preview state is kept in memory only. Refreshing or opening this page directly may clear it. Review your cart or continue shopping.</p>
        <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
          <ButtonLink href="/cart" variant="navy" size="lg">Return to cart</ButtonLink>
          <ButtonLink href="/collections/all" variant="outline" size="lg">Shop All</ButtonLink>
        </div>
      </Container>
    )
  }

  const { customer } = preview
  return (
    <Container className="py-10 md:py-16">
      <nav aria-label="Checkout progress" className="flex items-center justify-center text-[0.65rem] font-medium uppercase tracking-[0.16em] text-muted">
        <span className="text-navy">Cart</span>
        <span className="mx-3 h-px w-8 bg-gold sm:w-16" />
        <span className="text-navy">Checkout</span>
        <span className="mx-3 h-px w-8 bg-gold sm:w-16" />
        <span className="text-navy">Confirmation</span>
      </nav>

      <div className="mx-auto mt-10 max-w-4xl text-center">
        <div className="mx-auto grid size-16 place-items-center rounded-full bg-gold text-navy-ink">
          <Check aria-hidden className="size-7" strokeWidth={1.8} />
        </div>
        <p className="mt-6 text-xs uppercase tracking-[0.22em] text-gold-ink">Frontend preview</p>
        <h1 className="mt-3 font-display text-5xl leading-tight text-navy md:text-6xl">Your order preview is ready</h1>
        <p role="status" className="mx-auto mt-5 max-w-2xl text-sm leading-relaxed text-muted">No actual order was placed, no payment was taken, and no confirmation email was sent.</p>
      </div>

      <div className="mx-auto mt-10 max-w-4xl rounded-card border border-line bg-surface p-5 md:p-8">
        <div className="flex flex-col justify-between gap-4 border-b border-line pb-5 sm:flex-row sm:items-end">
          <div className="text-left">
            <p className="text-xs uppercase tracking-[0.18em] text-muted">Demo reference</p>
            <p className="mt-2 font-medium text-navy">{preview.reference}</p>
          </div>
          <p className="text-xs text-muted sm:text-right">Status: Preview only</p>
        </div>

        <div className="grid gap-8 pt-6 lg:grid-cols-[minmax(0,1fr)_16rem]">
          <section aria-labelledby="preview-items">
            <h2 id="preview-items" className="font-display text-3xl text-navy">Selected products</h2>
            <ul className="mt-4 divide-y divide-line border-y border-line">
              {preview.lines.map((line) => (
                <li key={line.sku} className="grid grid-cols-[4.5rem_minmax(0,1fr)_auto] items-center gap-4 py-4">
                  <div className="relative aspect-square overflow-hidden rounded-card bg-parchment">
                    {line.image ? <Image src={line.image.src} alt={line.image.alt} fill sizes="72px" className="object-cover" /> : <div className="flex size-full items-center justify-center text-center text-xs text-navy">No image</div>}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-navy">{line.product?.name}</p>
                    <p className="mt-1 text-xs text-muted">{line.variant?.label} × {line.quantity}</p>
                    <p className="mt-1 text-xs text-muted">{formatINRMinor(line.unitPriceMinor)} each</p>
                  </div>
                  <p className="text-sm font-medium text-navy">{formatINRMinor(line.lineTotalMinor)}</p>
                </li>
              ))}
            </ul>
            <div className="mt-5 flex justify-between border-t border-line pt-5">
              <span className="text-sm text-muted">Merchandise subtotal</span>
              <span className="font-display text-2xl text-navy">{formatINRMinor(preview.subtotalMinor)}</span>
            </div>
          </section>

          <aside aria-labelledby="address-summary" className="rounded-card border border-line p-5">
            <h2 id="address-summary" className="font-display text-2xl text-navy">Address preview</h2>
            <address className="mt-3 text-sm not-italic leading-relaxed text-muted">
              <span className="font-medium text-navy">{customer.fullName}</span><br />
              {customer.addressLine1}<br />
              {customer.addressLine2 && <>{customer.addressLine2}<br /></>}
              {customer.city}, {customer.state} {customer.postalCode}<br />
              {customer.country}
            </address>
            <dl className="mt-5 border-t border-line pt-4 text-xs">
              <dt className="text-muted">Email</dt><dd className="mt-1 break-all text-navy">{customer.email}</dd>
              <dt className="mt-3 text-muted">Phone</dt><dd className="mt-1 text-navy">{customer.phone}</dd>
              {customer.deliveryNote && <><dt className="mt-3 text-muted">Delivery note</dt><dd className="mt-1 text-navy">{customer.deliveryNote}</dd></>}
            </dl>
          </aside>
        </div>

        <div className="mt-7 grid gap-3 border-t border-line pt-5 text-sm sm:grid-cols-2">
          <p className="rounded-btn bg-parchment px-4 py-3 text-muted"><strong className="text-navy">Delivery:</strong> Status unconfirmed</p>
          <p className="rounded-btn bg-parchment px-4 py-3 text-muted"><strong className="text-navy">Payment:</strong> Not processed</p>
        </div>
      </div>

      <div className="mx-auto mt-7 flex max-w-4xl flex-col justify-between gap-3 sm:flex-row">
        <Link href="/cart" className="inline-flex min-h-11 items-center justify-center rounded-btn border border-navy px-6 text-[0.72rem] font-medium uppercase tracking-[0.18em] text-navy">Return to cart / edit selection</Link>
        <ButtonLink href="/collections/all" variant="navy" size="lg">Continue shopping</ButtonLink>
      </div>
    </Container>
  )
}
