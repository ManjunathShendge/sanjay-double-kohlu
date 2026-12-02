import { Star } from 'lucide-react'

import { cn } from '@/lib/utils/format'

/** Five stars filled to the nearest half, with an accessible text label. */
export function StarRating({
  rating,
  count,
  className,
  size = 'sm',
}: {
  rating: number
  count?: number
  className?: string
  size?: 'sm' | 'md'
}) {
  const iconSize = size === 'sm' ? 'size-3' : 'size-4'
  const label = `Rated ${rating.toFixed(1)} out of 5${count ? `, ${count.toLocaleString('en-IN')} reviews` : ''}`

  return (
    <div className={cn('flex items-center gap-1.5', className)}>
      <span role="img" aria-label={label} className="flex gap-0.5">
        {Array.from({ length: 5 }, (_, i) => {
          const fill = Math.min(Math.max(rating - i, 0), 1)
          return (
            <span key={i} className={cn('relative', iconSize)}>
              <Star aria-hidden className={cn('absolute inset-0 text-line', iconSize)} fill="currentColor" strokeWidth={0} />
              <span className="absolute inset-0 overflow-hidden" style={{ width: `${fill >= 0.75 ? 100 : fill >= 0.25 ? 50 : 0}%` }}>
                <Star aria-hidden className={cn('text-gold', iconSize)} fill="currentColor" strokeWidth={0} />
              </span>
            </span>
          )
        })}
      </span>
      {count !== undefined ? (
        <span aria-hidden className="text-xs tracking-wide text-muted">
          ({count.toLocaleString('en-IN')})
        </span>
      ) : null}
    </div>
  )
}
