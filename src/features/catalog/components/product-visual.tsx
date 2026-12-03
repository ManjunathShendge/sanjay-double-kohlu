import Image from 'next/image'

import { cn } from '@/lib/utils/format'

import type { CatalogImage } from '../model'

/** The product photograph, filling its positioned parent. */
export function ProductVisual({
  product,
  sizes = '(min-width: 1024px) 20vw, (min-width: 640px) 33vw, 50vw',
  className,
}: {
  product: { image?: CatalogImage }
  sizes?: string
  className?: string
}) {
  if (!product.image) return <div className="flex size-full items-center justify-center bg-parchment p-6 text-center font-display text-2xl text-navy">Image coming soon</div>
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
