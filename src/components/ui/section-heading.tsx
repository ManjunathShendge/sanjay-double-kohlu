import { ArrowRight } from 'lucide-react'
import Link from 'next/link'

import { cn } from '@/lib/utils/format'

import { Reveal } from './reveal'

/** Section title with an optional eyebrow and an optional "View all" link on the right. */
export function SectionHeading({
  id,
  eyebrow,
  title,
  viewAllHref,
  viewAllLabel = 'View all',
  className,
  tone = 'dark',
}: {
  id: string
  eyebrow?: string
  title: string
  viewAllHref?: string
  viewAllLabel?: string
  className?: string
  tone?: 'dark' | 'light'
}) {
  return (
    <Reveal className={cn('mb-8 flex items-end justify-between gap-6 md:mb-10', className)}>
      <div>
        {eyebrow ? (
          <p
            className={cn(
              'mb-2 text-xs font-semibold uppercase tracking-[0.16em]',
              tone === 'dark' ? 'text-honey-ink' : 'text-honey',
            )}
          >
            {eyebrow}
          </p>
        ) : null}
        <h2
          id={id}
          className={cn(
            'font-display text-3xl font-medium leading-tight md:text-[2.5rem]',
            tone === 'dark' ? 'text-forest' : 'text-white',
          )}
        >
          {title}
        </h2>
      </div>
      {viewAllHref ? (
        <Link
          href={viewAllHref}
          className={cn(
            'group hidden shrink-0 items-center gap-1.5 text-sm font-semibold sm:inline-flex',
            tone === 'dark' ? 'text-forest' : 'text-white',
          )}
        >
          {viewAllLabel}
          <ArrowRight
            aria-hidden
            className="size-4 transition-transform duration-200 group-hover:translate-x-1"
          />
        </Link>
      ) : null}
    </Reveal>
  )
}
