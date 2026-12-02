import Image from 'next/image'

import { cn } from '@/lib/utils/format'

import type { ProductSummary } from '../types'

/** The product photograph, filling its positioned parent. */
export function ProductVisual({
  product,
  sizes = '(min-width: 1024px) 20vw, (min-width: 640px) 33vw, 50vw',
  className,
}: {
  product: Pick<ProductSummary, 'image'>
  sizes?: string
  className?: string
}) {
  return (
    <Image
      src={product.image.src}
      alt={product.image.alt}
      fill
      sizes={sizes}
      className={cn('object-cover', className)}
    />
  )
}
