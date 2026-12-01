import Link from 'next/link'

import { Container, Section } from '@/components/ui/container'
import { ProductArt } from '@/components/ui/product-art'
import { RevealGroup, RevealItem } from '@/components/ui/reveal'
import { SectionHeading } from '@/components/ui/section-heading'

import type { CategoryTile } from '../_data/home'

export function CategoryRow({ categories }: { categories: CategoryTile[] }) {
  return (
    <Section aria-labelledby="categories-title">
      <Container>
        <SectionHeading
          id="categories-title"
          eyebrow="Browse the pantry"
          title="Shop by Category"
          viewAllHref="/collections/all"
        />
      </Container>

      {/* Scrolls sideways on small screens, becomes one row of eight on desktop. */}
      <RevealGroup
        as="ul"
        className="no-scrollbar mx-auto flex max-w-7xl snap-x snap-mandatory gap-4 overflow-x-auto px-6 pb-4 lg:grid lg:grid-cols-8 lg:overflow-visible lg:pb-0"
      >
        {categories.map((category) => (
          <RevealItem as="li" key={category.name} className="w-[9.5rem] shrink-0 snap-start lg:w-auto">
            <Link
              href={category.href}
              className="group flex h-full flex-col items-center rounded-[1.75rem] bg-surface px-3 pb-5 pt-4 text-center shadow-card transition-all duration-300 hover:-translate-y-1.5 hover:shadow-lift"
            >
              <span className="relative mb-3 grid aspect-square w-full place-items-center overflow-hidden rounded-full bg-honey-wash transition-colors duration-300 group-hover:bg-honey-soft">
                <span className="block w-[78%] transition-transform duration-500 group-hover:scale-110 group-hover:-rotate-3">
                  <ProductArt art={category.art} title="" className="pointer-events-none" />
                </span>
              </span>
              <span className="text-sm font-semibold leading-snug text-charcoal">{category.name}</span>
              <span className="mt-1 text-xs text-muted">{category.count} items</span>
            </Link>
          </RevealItem>
        ))}
      </RevealGroup>
    </Section>
  )
}
