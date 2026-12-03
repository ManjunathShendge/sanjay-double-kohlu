'use client'

import Link from 'next/link'

import { StarRating } from '@/components/ui/star-rating'
import { cn, discountPercent, formatINR } from '@/lib/utils/format'

import type { ProductSummary } from '../types'
import { AddToCartButton } from './add-to-cart-button'
import { ProductVisual } from './product-visual'

/**
 * The one product card used in every product grid, so all cards share size and layout.
 * The photo slowly zooms on hover and the add-to-cart bar rises over it; on touch
 * screens the bar stays visible.
 */
export function ProductCard({ product, className }: { product: ProductSummary; className?: string }) {
  const discount = discountPercent(product.price, product.mrp)
  const href = `/products/${product.slug}`

  return (
    <article className={cn('group relative flex h-full flex-col', className)}>
      <div className="relative aspect-square overflow-hidden rounded-card bg-parchment">
        <Link href={href} tabIndex={-1} aria-hidden className="absolute inset-0">
          <ProductVisual
            product={product}
            className="transition-transform duration-[1.6s] ease-luxe group-hover:scale-[1.08]"
          />
          {/* Soft vignette so badges and the cart bar always read. */}
          <span className="absolute inset-0 bg-linear-to-t from-navy-ink/45 via-transparent to-navy-ink/10" />
        </Link>

        {/* Inset gold hairline frame that draws in on hover. */}
        <span
          aria-hidden
          className="pointer-events-none absolute inset-3 border border-gold-light/0 transition-[border-color,inset] duration-700 ease-luxe group-hover:inset-2.5 group-hover:border-gold-light/70"
        />

        {discount > 0 ? (
          <span className="absolute left-3 top-3 bg-crimson px-2 py-1 text-micro font-medium uppercase tracking-[0.14em] text-white">
            Save {discount}%
          </span>
        ) : null}

        <div className="absolute inset-x-3 bottom-3 translate-y-[calc(100%+1rem)] opacity-0 transition-[transform,opacity] duration-500 ease-luxe group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:translate-y-0 group-focus-within:opacity-100 [@media(hover:none)]:translate-y-0 [@media(hover:none)]:opacity-100">
          <AddToCartButton sku={product.sku} productName={product.name} />
        </div>
      </div>

      <div className="flex flex-1 flex-col items-center px-1 pt-4 text-center">
        <p className="text-micro font-medium uppercase tracking-[0.28em] text-gold-ink">{product.categoryLabel}</p>
        <h3 className="mt-1.5 font-display text-xl leading-snug text-navy">
          <Link href={href} className="transition-colors hover:text-gold-ink">
            {product.name}
          </Link>
        </h3>
        <p className="mt-0.5 text-sm text-muted">{product.size}</p>
        {product.rating !== undefined && product.reviewCount !== undefined && <StarRating rating={product.rating} count={product.reviewCount} className="mt-2.5" />}
        <p className="mt-2 flex flex-wrap items-baseline justify-center gap-x-2.5">
          <span className="text-lg font-medium text-ink">{formatINR(product.price)}</span>
          {discount > 0 ? (
            <span className="text-sm text-muted line-through">
              <span className="sr-only">MRP </span>
              {formatINR(product.mrp)}
            </span>
          ) : null}
        </p>
      </div>
    </article>
  )
}
