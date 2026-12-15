import { ArrowUpRight, Clock, MapPin, Store, Truck } from 'lucide-react'

import { cn } from '@/lib/utils/format'
import type { Branch } from '../branches'
import { BranchShare } from './branch-share'

/** One location with its address, hours, directions and share buttons. Shared by the locations, home and contact pages. */
export function BranchCard({ branch, headingLevel = 'h3' }: { branch: Branch; headingLevel?: 'h2' | 'h3' }) {
  const Icon = branch.deliveryPoint ? Truck : Store
  const Heading = headingLevel
  const muted = branch.deliveryPoint ? 'text-white/80' : 'text-muted'
  return (
    <article aria-labelledby={`branch-${branch.id}`} className={cn(
      'group relative flex h-full min-h-87 flex-col overflow-hidden rounded-card border p-6 transition-[border-color,box-shadow] duration-300 motion-reduce:transition-none sm:p-7',
      branch.deliveryPoint ? 'border-navy bg-navy text-white' : 'border-line bg-surface hover:border-gold hover:shadow-card',
    )}>
      <div className="mb-7 flex items-center justify-between gap-3">
        <span className={cn('flex size-12 items-center justify-center rounded-full border', branch.deliveryPoint ? 'border-gold/40 text-gold-light' : 'border-line bg-ivory text-gold-ink')}>
          <Icon aria-hidden className="size-5" strokeWidth={1.4} />
        </span>
        <span className={cn('text-xs tracking-[0.14em]', branch.deliveryPoint ? 'text-gold-light' : 'text-muted')}>
          {branch.deliveryPoint ? 'FREE HOME DELIVERY' : `DELHI · ${branch.pincode}`}
        </span>
      </div>
      {branch.area && <p className={cn('text-xs uppercase tracking-[0.16em]', branch.deliveryPoint ? 'text-gold-light' : 'text-gold-ink')}>{branch.area}</p>}
      <Heading id={`branch-${branch.id}`} className={cn('mt-2 font-display text-[2rem] leading-[1.1]', !branch.deliveryPoint && 'text-navy')}>{branch.name}</Heading>
      <div className="mb-7 mt-5 space-y-4">
        {branch.addresses.map((address, index) => <div key={address} className="flex gap-2.5">
          {branch.addresses.length > 1 && <span aria-hidden className="mt-1 flex size-5 shrink-0 items-center justify-center rounded-full bg-parchment text-xs text-gold-ink">{index + 1}</span>}
          <address className={cn('text-sm not-italic leading-relaxed', muted)}>{address}</address>
        </div>)}
        {branch.hours && <p className={cn('flex items-center gap-2.5 text-sm', muted)}>
          <Clock aria-hidden className={cn('size-4 shrink-0', branch.deliveryPoint ? 'text-gold-light' : 'text-gold-ink')} strokeWidth={1.5} />
          <span><span className="sr-only">Opening hours: </span>{branch.hours}</span>
        </p>}
      </div>
      <a href={branch.mapsUrl} target="_blank" rel="noopener noreferrer"
        aria-label={`Get directions to ${branch.name} on Google Maps (opens in a new tab)`}
        className={cn('mt-auto flex min-h-12 items-center justify-between gap-3 border-t pt-4 text-sm font-medium transition-colors',
          branch.deliveryPoint ? 'border-white/20 text-gold-light hover:text-white' : 'border-line text-navy hover:text-gold-ink')}>
        <span className="flex items-center gap-2"><MapPin aria-hidden className="size-4" strokeWidth={1.5} />Get directions</span>
        <ArrowUpRight aria-hidden className="size-5 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 motion-reduce:transform-none motion-reduce:transition-none" strokeWidth={1.5} />
      </a>
      <BranchShare name={branch.name} address={branch.addresses[0] ?? ''} mapsUrl={branch.mapsUrl} dark={branch.deliveryPoint} />
    </article>
  )
}
