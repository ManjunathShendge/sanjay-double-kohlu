import Image from 'next/image'
import Link from 'next/link'

import { brand } from '@/lib/config/brand'
import { cn } from '@/lib/utils/format'

import logoMark from '../../../public/brand/logo-sm.webp'

/** Brand badge plus wordmark. The badge is the official logo with its background removed. */
export function Logo({ tone = 'dark', className }: { tone?: 'dark' | 'light'; className?: string }) {
  return (
    <Link href="/" aria-label={`${brand.name}, home`} className={cn('flex items-center gap-2 sm:gap-3', className)}>
      <Image src={logoMark} alt="" preload className="h-9 w-auto shrink-0 sm:h-12 lg:h-14" sizes="64px" />
      <span className="leading-none">
        <span
          className={cn(
            'block whitespace-nowrap font-display text-[1.05rem] font-medium tracking-wide max-[359px]:sr-only sm:text-xl lg:text-[1.45rem] xl:text-[1.55rem]',
            tone === 'dark' ? 'text-navy' : 'text-white',
          )}
        >
          {brand.name}
        </span>
        <span
          className={cn(
            'mt-1.5 hidden whitespace-nowrap text-[0.55rem] font-medium uppercase tracking-[0.34em] sm:block',
            tone === 'dark' ? 'text-gold-ink' : 'text-gold-light',
          )}
        >
          {brand.tagline}
        </span>
      </span>
    </Link>
  )
}
