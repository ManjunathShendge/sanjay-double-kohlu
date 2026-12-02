import { ArrowUpRight } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'

import { Container, Section } from '@/components/ui/container'
import { RevealGroup, RevealItem } from '@/components/ui/reveal'
import { SectionHeading } from '@/components/ui/section-heading'

import type { uses as usesData } from '../_data/home'

/**
 * "Shop by Use": helps shoppers pick the right oil or ghee for the job.
 * On desktop the photo panels form an accordion: the hovered or focused panel
 * widens and reveals its note. On smaller screens they scroll sideways.
 */
export function ShopByUse({ uses }: { uses: typeof usesData }) {
  return (
    <Section id="shop-by-use" aria-labelledby="uses-title" band className="bg-navy-deep text-white">
      <Container>
        <SectionHeading
          id="uses-title"
          eyebrow="The right oil for the ritual"
          title="Shop by"
          italic="Use"
          viewAllHref="/collections/all"
          viewAllLabel="All products"
          tone="light"
        />
        <RevealGroup
          as="ul"
          className="no-scrollbar -mx-6 flex snap-x snap-mandatory gap-4 overflow-x-auto px-6 lg:mx-0 lg:h-136 lg:gap-3 lg:overflow-visible lg:px-0"
        >
          {uses.map((use, i) => (
            <RevealItem
              as="li"
              key={use.label}
              className="group/use relative h-104 w-[72vw] max-w-80 shrink-0 snap-start lg:h-full lg:w-auto lg:max-w-none lg:flex-1 lg:transition-[flex-grow] lg:duration-700 lg:ease-luxe lg:hover:grow-[2.6] lg:has-focus-visible:grow-[2.6]"
            >
              <Link href={use.href} className="relative block h-full overflow-hidden rounded-card">
                <Image
                  src={use.image.src}
                  alt=""
                  fill
                  sizes="(min-width: 1024px) 40vw, 72vw"
                  style={use.focus ? { objectPosition: use.focus } : undefined}
                  className="object-cover transition-transform duration-[1.6s] ease-luxe group-hover/use:scale-105"
                />
                <span className="absolute inset-0 bg-linear-to-t from-navy-ink via-navy-ink/35 to-navy-ink/10 transition-colors duration-700" />
                <span className="absolute left-6 top-6 font-display text-sm italic text-gold-light">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <span className="absolute right-5 top-5 grid size-10 place-items-center rounded-full border border-white/30 text-white transition-all duration-500 group-hover/use:rotate-45 group-hover/use:border-gold group-hover/use:bg-gold group-hover/use:text-navy-ink">
                  <ArrowUpRight aria-hidden className="size-4" />
                </span>
                <span className="absolute inset-x-6 bottom-7 block">
                  <span className="block font-display text-3xl font-light leading-tight text-white lg:whitespace-nowrap">
                    {use.label}
                  </span>
                  <span className="mt-2 block text-sm font-light text-white/70 lg:max-h-0 lg:overflow-hidden lg:opacity-0 lg:transition-all lg:duration-700 lg:group-hover/use:max-h-10 lg:group-hover/use:opacity-100 lg:group-has-focus-visible/use:max-h-10 lg:group-has-focus-visible/use:opacity-100">
                    {use.note}
                  </span>
                </span>
              </Link>
            </RevealItem>
          ))}
        </RevealGroup>
      </Container>
    </Section>
  )
}
