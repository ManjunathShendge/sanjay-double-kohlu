import { ArrowRight, MapPin } from 'lucide-react'
import Link from 'next/link'

import { Container, Section } from '@/components/ui/container'
import { SectionHeading } from '@/components/ui/section-heading'
import { BranchCard } from '@/features/content/components/branch-card'
import { BranchScroller } from '@/features/content/components/branch-scroller'
import { getLocations } from '@/features/content/server/queries'

/** Every location in one swipeable row, those marked for the home page first. */
export async function VisitUs() {
  const branches = await getLocations()
  if (!branches.length) return null
  const picks = [...branches.filter(b => b.featured), ...branches.filter(b => !b.featured)]
  return (
    <Section id="visit-us" aria-labelledby="visit-us-title" className="scroll-mt-28">
      <Container>
        <SectionHeading id="visit-us-title" eyebrow="Visit us" title="Find Us" italic="Nearby" viewAllHref="/pages/locations" viewAllLabel={`All ${branches.length} locations`} />
        <BranchScroller>
          {picks.map(branch => (
            <li key={branch.id} className="w-[84%] shrink-0 snap-start sm:w-[46%] lg:w-[calc((100%-2.5rem)/3)]"><BranchCard branch={branch} /></li>
          ))}
        </BranchScroller>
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
