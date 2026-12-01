import Image from 'next/image'

import { ProductArt } from '@/components/ui/product-art'
import { cn } from '@/lib/utils/format'

import type { ProductSummary } from '../types'

/** Shows the product photo when one exists, otherwise the illustration. */
export function ProductVisual({
  product,
  sizes = '(min-width: 1024px) 20vw, (min-width: 640px) 33vw, 50vw',
  className,
}: {
  product: Pick<ProductSummary, 'name' | 'size' | 'image' | 'art'>
  sizes?: string
  className?: string
}) {
  if (product.image) {
    return (
      <Image
        src={product.image.src}
        alt={product.image.alt}
        fill
        sizes={sizes}
        className={cn('object-contain', className)}
      />
    )
  }
  return (
    <ProductArt
      art={product.art}
      title={`${product.name}, ${product.size}`}
      className={className}
    />
  )
}
