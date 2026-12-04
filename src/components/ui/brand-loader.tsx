import Image from 'next/image'

import { brand } from '@/lib/config/brand'

import logoMark from '../../../public/brand/logo.webp'

const trustWords = ['Pure', 'Traditional', 'Trusted']

/** Full-height loader shown while a page streams in: the badge, a gold ring and three trust words. */
export function BrandLoader() {
  return (
    <div role="status" aria-label={`Loading ${brand.name}`} className="flex min-h-[70dvh] flex-col items-center justify-center gap-8 px-5">
      <div className="relative grid size-36 place-items-center">
        <span
          aria-hidden
          className="loader-ring absolute inset-0 rounded-full bg-[conic-gradient(from_0deg,transparent_0deg,var(--color-gold)_300deg,var(--color-gold-light)_360deg)] [mask:radial-gradient(farthest-side,transparent_calc(100%-2px),#000_calc(100%-2px))]"
        />
        <span aria-hidden className="absolute inset-3 rounded-full bg-surface shadow-[0_18px_50px_-24px_rgb(7_13_38/0.45)]" />
        <Image src={logoMark} alt="" preload className="loader-badge relative h-24 w-auto" sizes="112px" />
      </div>
      <p aria-hidden className="flex items-center gap-3 text-micro font-medium uppercase tracking-[0.34em]">
        {trustWords.map((word, i) => (
          <span key={word} className="flex items-center gap-3">
            {i > 0 && <span className="size-1 rounded-full bg-gold" />}
            <span className="loader-word" style={{ animationDelay: `${i * 0.8}s` }}>{word}</span>
          </span>
        ))}
      </p>
    </div>
  )
}
