import Link from 'next/link'

import { cn } from '@/lib/utils/format'

export type ButtonVariant = 'primary' | 'secondary' | 'forest' | 'light'
export type ButtonSize = 'md' | 'lg'

const base =
  'inline-flex items-center justify-center gap-2 rounded-btn font-semibold transition-[background-color,color,border-color,transform] duration-200 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-60'

const variants: Record<ButtonVariant, string> = {
  // Amber fill with charcoal text: white on amber fails WCAG AA (2.2:1).
  primary: 'bg-honey text-charcoal hover:bg-[#d4930f]',
  secondary: 'border-2 border-forest text-forest hover:bg-forest hover:text-white',
  forest: 'bg-forest text-white hover:bg-forest-deep',
  light: 'border-2 border-white/80 text-white hover:bg-white hover:text-forest',
}

const sizes: Record<ButtonSize, string> = {
  md: 'h-11 px-5 text-sm',
  lg: 'h-13 px-7 text-base',
}

export function buttonClasses(variant: ButtonVariant = 'primary', size: ButtonSize = 'md', className?: string) {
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
