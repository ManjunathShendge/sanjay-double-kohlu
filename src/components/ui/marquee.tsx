import { cn } from '@/lib/utils/format'

/**
 * Infinite horizontal scroller. The list renders twice and the track slides by
 * half its width, so the loop is seamless. It pauses on hover, and with reduced
 * motion it becomes a static, centred row.
 */
export function Marquee({
  items,
  label,
  className,
  itemClassName,
  slow = false,
  fadeEdges = true,
}: {
  items: React.ReactNode[]
  label: string
  className?: string
  itemClassName?: string
  slow?: boolean
  /** Fades the row out at both ends. */
  fadeEdges?: boolean
}) {
  const row = (copy: number) => (
    <ul
      aria-hidden={copy > 0 || undefined}
      aria-label={copy === 0 ? label : undefined}
      className={cn('flex shrink-0 items-center', copy > 0 && 'motion-reduce:hidden')}
    >
      {items.map((item, i) => (
        <li key={`${copy}-${i}`} className={cn('flex shrink-0 items-center', itemClassName)}>
          {item}
        </li>
      ))}
    </ul>
  )

  return (
    <div
      className={cn(
        'group relative overflow-hidden',
        fadeEdges && 'mask-[linear-gradient(to_right,transparent,black_12%,black_88%,transparent)]',
        className,
      )}
    >
      <div
        className={cn(
          'flex w-max group-hover:[animation-play-state:paused] motion-reduce:w-full motion-reduce:animate-none motion-reduce:justify-center',
          slow ? 'animate-marquee-slow' : 'animate-marquee',
        )}
      >
        {row(0)}
        {row(1)}
      </div>
    </div>
  )
}
