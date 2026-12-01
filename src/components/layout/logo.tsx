import Image from 'next/image'
import Link from 'next/link'

import { brand } from '@/lib/config/brand'
import { cn } from '@/lib/utils/format'

import logoMark from '../../../public/brand/logo-sm.webp'

/** Brand badge plus wordmark. The badge is the official logo with its background removed. */
export function Logo({ tone = 'dark', className }: { tone?: 'dark' | 'light'; className?: string }) {
  return (
    <Link href="/" aria-label={`${brand.name}, home`} className={cn('flex items-center gap-2.5', className)}>
      <Image src={logoMark} alt="" priority className="h-10 w-auto shrink-0 sm:h-12 md:h-14" sizes="64px" />
      <span className="leading-none">
        <span
          className={cn(
            'block whitespace-nowrap font-display text-base font-semibold tracking-tight sm:text-lg md:text-xl',
            tone === 'dark' ? 'text-forest' : 'text-white',
          )}
        >
          {brand.name}
        </span>
        <span
          className={cn(
            'mt-1 hidden whitespace-nowrap text-[0.6rem] font-semibold uppercase tracking-[0.2em] sm:block',
            tone === 'dark' ? 'text-honey-ink' : 'text-honey',
          )}
        >
          {brand.tagline}
        </span>
      </span>
    </Link>
  )
}
