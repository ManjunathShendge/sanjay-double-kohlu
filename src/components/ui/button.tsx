import Link from 'next/link'

import { cn } from '@/lib/utils/format'

export type ButtonVariant = 'gold' | 'navy' | 'outline' | 'light'
export type ButtonSize = 'md' | 'lg'

// The ::before layer wipes in from the left on hover for a slow, tailored fill.
const base =
  'relative isolate inline-flex items-center justify-center gap-2.5 overflow-hidden rounded-btn text-label font-medium uppercase tracking-[0.2em] transition-[color,border-color] duration-500 ease-luxe before:absolute before:inset-0 before:-z-10 before:origin-right before:scale-x-0 before:transition-transform before:duration-500 before:ease-luxe hover:before:origin-left hover:before:scale-x-100 active:scale-[0.99] disabled:pointer-events-none disabled:opacity-60'

const variants: Record<ButtonVariant, string> = {
  // The logo's bright yellow with navy text: white on yellow fails WCAG AA.
  gold: 'bg-yellow text-navy-ink before:bg-yellow-light',
  navy: 'bg-navy text-white before:bg-navy-deep',
  outline: 'border border-navy/70 text-navy before:bg-navy hover:text-white',
  light: 'border border-white/60 text-white before:bg-white hover:text-navy-ink',
}

const sizes: Record<ButtonSize, string> = {
  md: 'h-11 px-6',
  lg: 'h-14 px-9',
}

export function buttonClasses(variant: ButtonVariant = 'gold', size: ButtonSize = 'md', className?: string) {
  return cn(base, variants[variant], sizes[size], className)
}

export function ButtonLink({
  href,
  variant,
  size,
  className,
  children,
}: {
  href: string
  variant?: ButtonVariant
  size?: ButtonSize
  className?: string
  children: React.ReactNode
}) {
  return (
    <Link href={href} className={buttonClasses(variant, size, className)}>
      {children}
    </Link>
  )
}
