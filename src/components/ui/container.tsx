import { cn } from '@/lib/utils/format'

/** Centres content at the 1280px max width with 24px side gutters. */
export function Container({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn('mx-auto w-full max-w-7xl px-6', className)}>{children}</div>
}

/**
 * Standard section rhythm. Each section pads by half the gap, so adjacent sections sit
 * 48px apart on mobile and 80px on desktop. Sections with their own background use
 * `band`, which adds full inner padding plus the half-gap as outer margin.
 */
export function Section({
  className,
  children,
  id,
  band = false,
  'aria-labelledby': labelledBy,
}: {
  className?: string
  children: React.ReactNode
  id?: string
  band?: boolean
  'aria-labelledby'?: string
}) {
  return (
    <section
      id={id}
      aria-labelledby={labelledBy}
      className={cn(band ? 'my-6 py-12 md:my-10 md:py-20' : 'py-6 md:py-10', className)}
    >
      {children}
    </section>
  )
}
