'use client'

import { ArrowLeft, ArrowRight } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import { cn } from '@/lib/utils/format'

/**
 * A swipeable row of location cards. From tablet width up, arrows sit over the row's
 * edges, each shown only while there are more cards to scroll to on its side.
 */
export function BranchScroller({ children }: { children: React.ReactNode }) {
  const rowRef = useRef<HTMLUListElement>(null)
  const [edges, setEdges] = useState({ left: false, right: false })

  useEffect(() => {
    const row = rowRef.current
    if (!row) return
    const update = () => {
      // A few pixels of slack, as snapping and zoom leave fractional scroll positions.
      const left = row.scrollLeft > 4
      const right = row.scrollLeft + row.clientWidth < row.scrollWidth - 4
      setEdges(prev => (prev.left === left && prev.right === right ? prev : { left, right }))
    }
    // The observer also fires once on start, which sets the first state.
    const observer = new ResizeObserver(update)
    observer.observe(row)
    row.addEventListener('scroll', update, { passive: true })
    return () => { observer.disconnect(); row.removeEventListener('scroll', update) }
  }, [])

  function scroll(direction: 1 | -1) {
    const row = rowRef.current
    const card = row?.querySelector('li')
    if (!row || !card) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    row.scrollBy({ left: direction * (card.clientWidth + 20), behavior: reduce ? 'auto' : 'smooth' })
  }

  const arrow = (shown: boolean) => cn(
    'absolute top-1/2 z-10 hidden size-12 -translate-y-1/2 place-items-center rounded-full border border-line bg-surface text-navy shadow-card transition-[opacity,background-color,border-color,color] duration-300 hover:border-gold hover:bg-gold hover:text-navy-ink md:grid',
    !shown && 'pointer-events-none opacity-0',
  )

  return (
    <div className="relative">
      <ul ref={rowRef} className="-mx-5 flex snap-x snap-mandatory gap-5 overflow-x-auto scroll-px-5 px-5 pb-2 sm:-mx-8 sm:scroll-px-8 sm:px-8 [scrollbar-width:none] lg:mx-0 lg:scroll-px-0 lg:px-0">
        {children}
      </ul>
      <button type="button" aria-label="Previous locations" aria-hidden={!edges.left} tabIndex={edges.left ? 0 : -1} onClick={() => scroll(-1)} className={cn(arrow(edges.left), 'left-0 lg:-left-6')}>
        <ArrowLeft aria-hidden className="size-4" />
      </button>
      <button type="button" aria-label="Next locations" aria-hidden={!edges.right} tabIndex={edges.right ? 0 : -1} onClick={() => scroll(1)} className={cn(arrow(edges.right), 'right-0 lg:-right-6')}>
        <ArrowRight aria-hidden className="size-4" />
      </button>
    </div>
  )
}
