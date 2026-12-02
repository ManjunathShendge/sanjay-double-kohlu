import { cn } from '@/lib/utils/format'

/** Centres content at the 1360px max width with 24px side gutters (40px on desktop). */
export function Container({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn('mx-auto w-full max-w-340 px-6 lg:px-10', className)}>{children}</div>
}

/**
 * Standard section rhythm. Generous vertical space is part of the premium feel:
 * adjacent sections sit 80px apart on mobile and 140px on desktop. Sections with
 * their own background use `band`, which adds full inner padding plus outer margin.
 */
export function Section({
  className,
  children,
  id,
  band = false,
  'aria-labelledby': labelledBy,
  'aria-label': label,
}: {
  className?: string
  children: React.ReactNode
  id?: string
  band?: boolean
  'aria-labelledby'?: string
  'aria-label'?: string
}) {
  return (
    <section
      id={id}
      aria-labelledby={labelledBy}
      aria-label={label}
      className={cn(band ? 'my-10 py-20 md:my-17.5 md:py-32' : 'py-10 md:py-17.5', className)}
    >
      {children}
    </section>
  )
}
