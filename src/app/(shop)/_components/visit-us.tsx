import { ArrowRight, MapPin } from 'lucide-react'
import Link from 'next/link'

import { Container, Section } from '@/components/ui/container'
import { SectionHeading } from '@/components/ui/section-heading'
import { branches } from '@/features/content/branches'
import { BranchCard } from '@/features/content/components/branch-card'

// The main address, the free home delivery point, and a west Delhi branch for spread.
const featured = ['vishwas-nagar', 'shahdara', 'tri-nagar'] as const
const picks = featured.flatMap(id => branches.filter(b => b.id === id))

/** Three locations on the home page; swipeable below desktop, a three-column row above it. */
export function VisitUs() {
  return (
    <Section aria-labelledby="visit-us-title">
      <Container>
        <SectionHeading id="visit-us-title" eyebrow="Visit us" title="Find Us" italic="Nearby" viewAllHref="/pages/locations" viewAllLabel={`All ${branches.length} locations`} />
        <ul className="-mx-5 flex snap-x snap-mandatory gap-5 overflow-x-auto scroll-px-5 px-5 pb-2 sm:-mx-8 sm:scroll-px-8 sm:px-8 [scrollbar-width:none] lg:mx-0 lg:grid lg:grid-cols-3 lg:overflow-visible lg:px-0">
          {picks.map(branch => (
            <li key={branch.id} className="w-[84%] shrink-0 snap-start sm:w-[46%] lg:w-auto"><BranchCard branch={branch} /></li>
          ))}
        </ul>
        <Link href="/pages/locations" className="group mt-8 flex flex-col gap-4 rounded-card border border-line bg-parchment/60 p-5 transition-colors hover:border-gold sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <span className="flex items-center gap-4">
            <span className="grid size-11 shrink-0 place-items-center rounded-full bg-navy text-gold-light"><MapPin aria-hidden className="size-5" strokeWidth={1.5} /></span>
            <span><span className="block font-display text-2xl text-navy">{branches.length} locations across Delhi</span><span className="text-sm text-muted">See every branch on the map, with directions.</span></span>
          </span>
          <span className="flex items-center gap-2 text-sm font-medium text-navy">View all locations<ArrowRight aria-hidden className="size-4 transition-transform group-hover:translate-x-1 motion-reduce:transform-none" /></span>
        </Link>
      </Container>
    </Section>
  )
}
