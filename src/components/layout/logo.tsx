import Image from 'next/image'
import Link from 'next/link'

import { brand } from '@/lib/config/brand'
import { cn } from '@/lib/utils/format'

import logoMark from '../../../public/brand/logo.webp'

/** The official badge on its own; the brand name is in the badge and the link label. */
export function Logo({ className }: { tone?: 'dark' | 'light'; className?: string }) {
  return (
    <Link href="/" aria-label={`${brand.name}, home`} className={cn('flex items-center', className)}>
      <Image src={logoMark} alt="" preload className="h-12 w-auto shrink-0 sm:h-14 lg:h-16" sizes="(min-width: 1024px) 72px, 64px" />
    </Link>
  )
}
