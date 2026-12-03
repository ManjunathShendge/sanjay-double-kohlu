import { cn } from '@/lib/utils/format'

/** Centres content at the 1360px max width with 20px side gutters, 32px on tablet and 56px on desktop. */
export function Container({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn('mx-auto w-full max-w-340 px-5 sm:px-8 lg:px-14', className)}>{children}</div>
}

/**
 * Standard section rhythm. Generous vertical space is part of the premium feel:
 * adjacent sections sit 112px apart on mobile and 192px on desktop. Sections with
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
      className={cn(band ? 'my-14 py-20 md:my-24 md:py-32' : 'py-14 md:py-24', className)}
    >
      {children}
    </section>
  )
}
