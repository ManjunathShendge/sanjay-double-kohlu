import Image from 'next/image'

import { cn } from '@/lib/utils/format'

import type { CatalogImage } from '../model'

/** Shown wherever a product has no photograph yet. */
export const PRODUCT_PLACEHOLDER = '/images/product-placeholder.jpg'

/** The product photograph, or the placeholder, filling its positioned parent. */
export function ProductVisual({
  product,
  sizes = '(min-width: 1024px) 20vw, (min-width: 640px) 33vw, 50vw',
  className,
}: {
  product: { image?: CatalogImage }
  sizes?: string
  className?: string
}) {
  return (
    <Image
      src={product.image?.src ?? PRODUCT_PLACEHOLDER}
      alt={product.image?.alt ?? ''}
      fill
      sizes={sizes}
      className={cn('object-cover', className)}
    />
  )
}
