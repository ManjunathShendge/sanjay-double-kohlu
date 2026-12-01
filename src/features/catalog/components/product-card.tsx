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

/** The one product card used in every product grid, so all cards share size and layout. */
export function ProductCard({ product, className }: { product: ProductSummary; className?: string }) {
  const [wishlisted, setWishlisted] = useState(false)
  const discount = discountPercent(product.price, product.mrp)
  const href = `/products/${product.slug}`

  return (
    <motion.article
      whileHover={{ y: -6 }}
      transition={{ type: 'spring', stiffness: 320, damping: 24 }}
      className={cn(
        'group relative flex h-full flex-col overflow-hidden rounded-card bg-surface shadow-card transition-shadow duration-300 hover:shadow-lift',
        className,
      )}
    >
      <div className="relative aspect-square bg-honey-wash">
        <Link href={href} tabIndex={-1} aria-hidden className="absolute inset-0 p-5">
          <span className="relative block h-full w-full transition-transform duration-500 ease-out group-hover:scale-[1.06]">
            <ProductVisual product={product} />
          </span>
        </Link>

        {discount > 0 ? (
          <span className="absolute left-3 top-3 rounded-full bg-terracotta-ink px-2.5 py-1 text-xs font-semibold text-white">
            -{discount}%
          </span>
        ) : null}

        <button
          type="button"
          onClick={() => setWishlisted((w) => !w)}
          aria-pressed={wishlisted}
          aria-label={wishlisted ? `Remove ${product.name} from wishlist` : `Add ${product.name} to wishlist`}
          className={cn(
            'absolute right-3 top-3 grid size-9 place-items-center rounded-full bg-white/95 shadow-card transition-all duration-200',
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
              className={cn('size-4', wishlisted ? 'text-terracotta-ink' : 'text-forest')}
              fill={wishlisted ? 'currentColor' : 'none'}
            />
          </motion.span>
        </button>
      </div>

      <div className="flex flex-1 flex-col gap-2 p-4">
        <p className="text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-muted">
          {product.categoryLabel}
        </p>
        <h3 className="line-clamp-2 min-h-[2.6rem] text-[0.95rem] font-semibold leading-snug text-charcoal">
          <Link href={href} className="hover:text-forest">
            {product.name}
            <span className="font-normal text-muted"> · {product.size}</span>
          </Link>
        </h3>
        <StarRating rating={product.rating} count={product.reviewCount} />
        <p className="flex items-baseline gap-2">
          <span className="text-lg font-bold text-charcoal">{formatINR(product.price)}</span>
          {discount > 0 ? (
            <span className="text-sm text-muted line-through">
              <span className="sr-only">MRP </span>
              {formatINR(product.mrp)}
            </span>
          ) : null}
        </p>
        <div className="mt-auto pt-2">
          <AddToCartButton sku={product.sku} productName={product.name} />
        </div>
      </div>
    </motion.article>
  )
}
