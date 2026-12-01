import { ChefHat, Citrus, CookingPot, FlameKindling, Sparkles } from 'lucide-react'
import Link from 'next/link'

import { Container, Section } from '@/components/ui/container'
import { RevealGroup, RevealItem } from '@/components/ui/reveal'
import { SectionHeading } from '@/components/ui/section-heading'

import type { UseIcon, uses as usesData } from '../_data/home'

const icons: Record<UseIcon, typeof ChefHat> = {
  everyday: ChefHat,
  frying: CookingPot,
  pickles: Citrus,
  care: Sparkles,
  puja: FlameKindling,
}

/** "Shop by Use": helps shoppers pick the right oil or ghee for the job. */
export function ShopByUse({ uses }: { uses: typeof usesData }) {
  return (
    <Section id="shop-by-use" aria-labelledby="uses-title" band className="bg-surface">
      <Container>
        <SectionHeading
          id="uses-title"
          eyebrow="The right oil for the job"
          title="Shop by Use"
          viewAllHref="/collections/all"
          viewAllLabel="All products"
        />
        <RevealGroup as="ul" className="flex flex-wrap justify-center gap-y-8">
          {uses.map((use) => {
            const Icon = icons[use.icon]
            return (
              <RevealItem as="li" key={use.label} className="basis-1/2 px-2 sm:basis-1/3 lg:basis-1/5">
                <Link href={use.href} className="group flex flex-col items-center gap-4 text-center">
                  <span className="relative grid size-28 place-items-center rounded-full bg-honey-soft transition-colors duration-300 group-hover:bg-honey md:size-32">
                    <span
                      aria-hidden
                      className="absolute inset-0 rounded-full border border-honey/50 transition-transform duration-500 group-hover:scale-110"
                    />
                    <Icon
                      aria-hidden
                      strokeWidth={1.4}
                      className="size-10 text-forest transition-transform duration-300 group-hover:scale-110 md:size-11"
                    />
                  </span>
                  <span className="font-semibold text-charcoal group-hover:text-forest">{use.label}</span>
                </Link>
              </RevealItem>
            )
          })}
        </RevealGroup>
      </Container>
    </Section>
  )
}
