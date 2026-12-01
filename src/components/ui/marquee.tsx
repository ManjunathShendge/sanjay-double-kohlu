import { cn } from '@/lib/utils/format'

/**
 * Infinite horizontal scroller for logo rows. The list renders twice and the
 * track slides by half its width, so the loop is seamless. It pauses on hover,
 * and with reduced motion it becomes a static, centred row.
 */
export function Marquee({
  items,
  label,
  className,
  itemClassName,
}: {
  items: React.ReactNode[]
  label: string
  className?: string
  itemClassName?: string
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
        'group relative overflow-hidden mask-[linear-gradient(to_right,transparent,black_12%,black_88%,transparent)]',
        className,
      )}
    >
      <div className="flex w-max animate-marquee group-hover:[animation-play-state:paused] motion-reduce:w-full motion-reduce:animate-none motion-reduce:justify-center">
        {row(0)}
        {row(1)}
      </div>
    </div>
  )
}
