import { cn } from '@/lib/utils/format'

/** Thin gold rule with a centred diamond, used under centred headings. Decorative. */
export function Ornament({ className, tone = 'dark' }: { className?: string; tone?: 'dark' | 'light' }) {
  return (
    <span aria-hidden className={cn('flex items-center gap-3', tone === 'dark' ? 'text-gold' : 'text-gold-light', className)}>
      <span className="h-px w-14 bg-linear-to-r from-transparent to-current" />
      <span className="size-1.5 rotate-45 border border-current" />
      <span className="size-2 rotate-45 bg-current" />
      <span className="size-1.5 rotate-45 border border-current" />
      <span className="h-px w-14 bg-linear-to-l from-transparent to-current" />
    </span>
  )
}
