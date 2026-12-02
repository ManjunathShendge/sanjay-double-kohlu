import { ArrowRight } from 'lucide-react'
import Link from 'next/link'

import { cn } from '@/lib/utils/format'

import { Ornament } from './ornament'
import { Reveal } from './reveal'

/**
 * Section title with an optional eyebrow and "View all" link.
 * `align="center"` stacks everything centred with a gold ornament, for set-piece sections.
 */
export function SectionHeading({
  id,
  eyebrow,
  title,
  italic,
  viewAllHref,
  viewAllLabel = 'View all',
  className,
  tone = 'dark',
  align = 'left',
}: {
  id: string
  eyebrow?: string
  title: string
  /** Trailing words set in gold italic, e.g. "Category" in "Shop by Category". */
  italic?: string
  viewAllHref?: string
  viewAllLabel?: string
  className?: string
  tone?: 'dark' | 'light'
  align?: 'left' | 'center'
}) {
  const centred = align === 'center'
  return (
    <Reveal
      className={cn(
        'mb-10 flex gap-6 md:mb-14',
        centred ? 'flex-col items-center text-center' : 'items-end justify-between',
        className,
      )}
    >
      <div className={cn(centred && 'flex flex-col items-center')}>
        {eyebrow ? (
          <p
            className={cn(
              'mb-4 flex items-center gap-3 text-[0.7rem] font-medium uppercase tracking-[0.32em]',
              tone === 'dark' ? 'text-gold-ink' : 'text-gold-light',
            )}
          >
            {!centred ? <span aria-hidden className="h-px w-10 bg-current" /> : null}
            {eyebrow}
          </p>
        ) : null}
        <h2
          id={id}
          className={cn(
            'font-display text-4xl font-light leading-[1.05] md:text-[3.4rem]',
            tone === 'dark' ? 'text-navy' : 'text-white',
          )}
        >
          {title}
          {italic ? (
            <>
              {' '}
              <em className={cn('font-normal', tone === 'dark' ? 'text-gold-ink' : 'text-gold-light')}>{italic}</em>
            </>
          ) : null}
        </h2>
        {centred ? <Ornament className="mt-6" tone={tone} /> : null}
      </div>
      {viewAllHref ? (
        <Link
          href={viewAllHref}
          className={cn(
            'group shrink-0 items-center gap-2 border-b pb-1 text-[0.72rem] font-medium uppercase tracking-[0.22em] transition-colors',
            centred ? 'inline-flex' : 'hidden sm:inline-flex',
            tone === 'dark'
              ? 'border-navy/30 text-navy hover:border-gold hover:text-gold-ink'
              : 'border-white/40 text-white hover:border-gold-light hover:text-gold-light',
          )}
        >
          {viewAllLabel}
          <ArrowRight aria-hidden className="size-3.5 transition-transform duration-300 group-hover:translate-x-1" />
        </Link>
      ) : null}
    </Reveal>
  )
}
