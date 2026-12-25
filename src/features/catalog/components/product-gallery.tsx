'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import Image from 'next/image'
import { ChevronLeft, ChevronRight } from 'lucide-react'

import { cn } from '@/lib/utils/format'

import type { CatalogImage } from '../model'
import { PRODUCT_PLACEHOLDER } from './product-visual'

/**
 * Main product photo with a vertical, scrollable thumbnail rail on its left.
 * On phones the rail sits under the photo and scrolls sideways.
 * The rail is positioned absolutely so the main photo alone sets the height.
 * Give it a key from galleryKey() so a new set of photos starts from the first.
 */
export function ProductGallery({
  images,
  sizes,
  className,
  children,
}: {
  images: CatalogImage[]
  sizes: string
  className?: string
  /** Overlays drawn over the main photo, such as a badge. */
  children?: ReactNode
}) {
  const [index, setIndex] = useState(0)
  const rail = useRef<HTMLDivElement>(null)
  const count = images.length
  const current = images[Math.min(index, count - 1)]
  const show = (next: number) => setIndex((next + count) % count)

  // Keep the selected thumbnail in view inside the rail without scrolling the page.
  useEffect(() => {
    const container = rail.current
    const thumb = container?.querySelector<HTMLElement>(`[data-index="${index}"]`)
    if (!container || !thumb) return
    const vertical = container.scrollHeight > container.clientHeight
    if (vertical) {
      const top = thumb.offsetTop - (container.clientHeight - thumb.offsetHeight) / 2
      container.scrollTo({ top, behavior: 'smooth' })
    } else {
      const left = thumb.offsetLeft - (container.clientWidth - thumb.offsetWidth) / 2
      container.scrollTo({ left, behavior: 'smooth' })
    }
  }, [index])

  const main = (
    <div className="relative aspect-4/5 overflow-hidden rounded-card bg-parchment">
      <Image
        key={current?.src ?? PRODUCT_PLACEHOLDER}
        src={current?.src ?? PRODUCT_PLACEHOLDER}
        alt={current?.alt ?? ''}
        fill
        sizes={sizes}
        preload={index === 0}
        className="animate-[gallery-fade_400ms_var(--ease-luxe)] object-cover motion-reduce:animate-none"
      />
      {children}
      {count > 1 && <>
        <button type="button" aria-label="Previous photo" onClick={() => show(index - 1)} className="absolute left-3 top-1/2 z-10 grid size-10 -translate-y-1/2 cursor-pointer place-items-center rounded-full bg-ivory/85 text-navy shadow-card backdrop-blur-sm transition-colors hover:bg-ivory"><ChevronLeft aria-hidden className="size-5" /></button>
        <button type="button" aria-label="Next photo" onClick={() => show(index + 1)} className="absolute right-3 top-1/2 z-10 grid size-10 -translate-y-1/2 cursor-pointer place-items-center rounded-full bg-ivory/85 text-navy shadow-card backdrop-blur-sm transition-colors hover:bg-ivory"><ChevronRight aria-hidden className="size-5" /></button>
        <span aria-live="polite" className="absolute right-3 top-3 z-10 rounded-full bg-navy-ink/70 px-3 py-1 text-micro tracking-[0.14em] text-white">{index + 1} / {count}</span>
      </>}
    </div>
  )

  if (count < 2) return <div className={className}>{main}</div>

  return (
    <div className={cn('flex flex-col-reverse gap-3 sm:grid sm:grid-cols-[4.5rem_1fr] sm:gap-4', className)}>
      <div className="relative">
        <div
          ref={rail}
          role="tablist"
          aria-label="Product photos"
          onKeyDown={(event) => {
            const step = event.key === 'ArrowDown' || event.key === 'ArrowRight' ? 1 : event.key === 'ArrowUp' || event.key === 'ArrowLeft' ? -1 : 0
            if (!step) return
            event.preventDefault()
            const next = (index + step + count) % count
            show(next)
            rail.current?.querySelector<HTMLElement>(`[data-index="${next}"]`)?.focus()
          }}
          className="flex gap-2.5 overflow-x-auto overscroll-contain p-1 sm:absolute sm:inset-0 sm:flex-col sm:overflow-x-hidden sm:overflow-y-auto"
        >
          {images.map((photo, i) => (
            <button
              key={photo.src}
              type="button"
              role="tab"
              data-index={i}
              aria-selected={i === index}
              aria-label={`Show photo ${i + 1} of ${count}`}
              tabIndex={i === index ? 0 : -1}
              onClick={() => show(i)}
              className={cn(
                'relative aspect-4/5 w-16 shrink-0 cursor-pointer overflow-hidden rounded-card bg-parchment ring-offset-2 ring-offset-ivory transition-[opacity,box-shadow] duration-300 sm:w-full',
                i === index ? 'ring-2 ring-gold' : 'opacity-60 hover:opacity-100',
              )}
            >
              <Image src={photo.src} alt="" fill sizes="80px" className="object-cover" />
            </button>
          ))}
        </div>
      </div>
      {main}
    </div>
  )
}
