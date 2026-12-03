'use client'

import { motion } from 'framer-motion'
import { Heart } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'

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
  const [wishlisted, setWishlisted] = useState(false)
  const discount = discountPercent(product.price, product.mrp)
  const href = `/products/${product.slug}`

  return (
    <article className={cn('group relative flex h-full flex-col', className)}>
      <div className="relative aspect-4/5 overflow-hidden rounded-card bg-parchment">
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
          <span className="absolute left-4 top-4 bg-crimson px-2.5 py-1 text-[0.65rem] font-medium uppercase tracking-[0.18em] text-white">
            Save {discount}%
          </span>
        ) : null}

        <button
          type="button"
          onClick={() => setWishlisted((w) => !w)}
          aria-pressed={wishlisted}
          aria-label={wishlisted ? `Remove ${product.name} from wishlist` : `Add ${product.name} to wishlist`}
          className={cn(
            'absolute right-4 top-4 grid size-9 place-items-center rounded-full bg-ivory/90 backdrop-blur transition-all duration-300',
            'opacity-0 group-hover:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100',
            wishlisted && 'opacity-100',
          )}
        >
          <motion.span
            key={String(wishlisted)}
            initial={{ scale: 0.6 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 500, damping: 15 }}
          >
            <Heart
              aria-hidden
              className={cn('size-4', wishlisted ? 'text-crimson' : 'text-navy')}
              fill={wishlisted ? 'currentColor' : 'none'}
              strokeWidth={1.5}
            />
          </motion.span>
        </button>

        <div className="absolute inset-x-3 bottom-3 translate-y-[calc(100%+1rem)] opacity-0 transition-[transform,opacity] duration-500 ease-luxe group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:translate-y-0 group-focus-within:opacity-100 [@media(hover:none)]:translate-y-0 [@media(hover:none)]:opacity-100">
          <AddToCartButton sku={product.sku} productName={product.name} />
        </div>
      </div>

      <div className="flex flex-1 flex-col items-center px-2 pt-5 text-center">
        <p className="text-[0.62rem] font-medium uppercase tracking-[0.28em] text-gold-ink">{product.categoryLabel}</p>
        <h3 className="mt-2 font-display text-xl leading-snug text-navy md:text-[1.4rem]">
          <Link href={href} className="transition-colors hover:text-gold-ink">
            {product.name}
          </Link>
        </h3>
        <p className="mt-0.5 text-xs tracking-wide text-muted">{product.size}</p>
        {product.rating !== undefined && product.reviewCount !== undefined && <StarRating rating={product.rating} count={product.reviewCount} className="mt-2.5" />}
        <p className="mt-2.5 flex items-baseline gap-2.5">
          <span className="text-base font-medium tracking-wide text-ink">{formatINR(product.price)}</span>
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
