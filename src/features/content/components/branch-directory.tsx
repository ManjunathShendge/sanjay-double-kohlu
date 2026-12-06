'use client'

import { MapPin, Search, X } from 'lucide-react'
import { useId, useState } from 'react'

import { cn } from '@/lib/utils/format'
import type { Branch } from '../branches'
import { BranchCard } from './branch-card'

type Filter = 'all' | 'branches' | 'delivery'
const filters: { value: Filter; label: string }[] = [
  { value: 'all', label: 'All locations' },
  { value: 'branches', label: 'Branches' },
  { value: 'delivery', label: 'Delivery point' },
]

export function BranchDirectory({ branches }: { branches: Branch[] }) {
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const searchId = useId()
  const terms = query.toLowerCase().trim().split(/\s+/).filter(Boolean)
  const visible = branches.filter(branch => {
    const text = [branch.name, branch.area, branch.pincode, ...branch.addresses].join(' ').toLowerCase()
    return terms.every(term => text.includes(term)) &&
      (filter === 'all' || (filter === 'delivery' ? branch.deliveryPoint : !branch.deliveryPoint))
  })

  return (
    <>
      <div className="flex flex-col gap-6 border-b border-line pb-7 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.24em] text-gold-ink">Your neighbourhood, our home</p>
          <h2 id="directory-heading" className="mt-3 font-display text-4xl text-navy sm:text-5xl">Find your nearest branch.</h2>
        </div>
        <div className="w-full lg:max-w-90">
          <label htmlFor={searchId} className="mb-2 block text-sm text-muted">Search by area or pincode</label>
          <div className="relative">
            <Search aria-hidden className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-gold-ink" strokeWidth={1.5} />
            <input id={searchId} type="search" value={query} onChange={event => setQuery(event.target.value)}
              placeholder="Try Shahdara or 110032"
              className="h-13 w-full rounded-btn border border-line bg-surface pl-12 pr-12 text-base text-navy placeholder:text-muted focus:border-gold [&::-webkit-search-cancel-button]:appearance-none" />
            {query && <button type="button" onClick={() => setQuery('')} aria-label="Clear location search"
              className="absolute right-1 top-1/2 grid size-11 -translate-y-1/2 cursor-pointer place-items-center text-muted hover:text-navy"><X aria-hidden className="size-4" /></button>}
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-4 py-6 sm:flex-row sm:items-center sm:justify-between">
        <div role="group" aria-label="Filter locations" className="flex flex-wrap gap-2">
          {filters.map(item => <button key={item.value} type="button" aria-pressed={filter === item.value}
            onClick={() => setFilter(item.value)}
            className={cn('min-h-11 cursor-pointer rounded-full border px-4 py-2 text-sm transition-colors duration-200 motion-reduce:transition-none sm:px-5',
              filter === item.value ? 'border-navy bg-navy text-white' : 'border-line bg-surface text-muted hover:border-navy hover:text-navy')}>
            {item.label}
          </button>)}
        </div>
        <p role="status" aria-live="polite" aria-atomic="true" className="text-sm text-muted">
          {visible.length} {visible.length === 1 ? 'location' : 'locations'}{query.trim() || filter !== 'all' ? ' found' : ' across Delhi'}
        </p>
      </div>

      {visible.length ? (
        <ul className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {visible.map(branch => (
            <li key={branch.id}><BranchCard branch={branch} /></li>
          ))}
        </ul>
      ) : (
        <div className="rounded-card border border-dashed border-line bg-surface px-6 py-16 text-center">
          <MapPin aria-hidden className="mx-auto size-8 text-gold-ink" strokeWidth={1.25} />
          <h3 className="mt-4 font-display text-3xl text-navy">No locations found.</h3>
          <p className="mx-auto mt-2 max-w-sm text-sm text-muted">Try a different area or pincode, or browse all our locations below.</p>
          <button type="button" onClick={() => { setQuery(''); setFilter('all') }} className="mt-6 min-h-12 cursor-pointer rounded-btn bg-navy px-6 py-3 text-sm text-white hover:bg-navy-deep">Show all locations</button>
        </div>
      )}
    </>
  )
}
