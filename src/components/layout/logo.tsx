import Image from 'next/image'
import Link from 'next/link'

import { brand } from '@/lib/config/brand'
import { cn } from '@/lib/utils/format'

import logoMark from '../../../public/brand/logo.webp'

/**
 * The official badge. `withName` sets the company name beside it in the site header;
 * elsewhere the name is in the badge and the link label.
 */
export function Logo({ className, withName }: { tone?: 'dark' | 'light'; className?: string; withName?: boolean }) {
  return (
    <Link href="/" aria-label={`${brand.name}, home`} className={cn('flex items-center gap-2.5 sm:gap-3 lg:gap-3.5', className)}>
      <Image src={logoMark} alt="" preload className="h-11 w-auto shrink-0 sm:h-14 lg:h-16" sizes="(min-width: 1024px) 72px, 64px" />
      {withName ? (
        // Phones: two small lines that scale with the screen (10px to 13px).
        // Tablets: one line at 14px. Desktop: one line scaling from 12px to 18px.
        <span
          aria-hidden
          className="min-w-0 font-display text-[clamp(0.625rem,2.9vw,0.8125rem)] font-semibold uppercase leading-tight tracking-[0.02em] text-navy md:text-sm md:tracking-[0.04em] lg:text-[clamp(0.75rem,0.9vw,1.125rem)]"
        >
          <span className="block whitespace-nowrap md:inline">Sanjay Double Kohlu </span>
          <span className="block whitespace-nowrap md:inline">Brand India Pvt. Ltd.</span>
        </span>
      ) : null}
    </Link>
  )
}
