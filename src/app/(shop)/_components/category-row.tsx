import { ProductVisual } from '@/features/catalog/components/product-visual'
import Link from 'next/link'

import { Container, Section } from '@/components/ui/container'
import { RevealGroup, RevealItem } from '@/components/ui/reveal'
import { SectionHeading } from '@/components/ui/section-heading'

import type { CatalogImage } from '@/features/catalog/model'
type CategoryTile = { name: string; href: string; count: number; image?: CatalogImage }

/** Arched photo tiles, echoing the temple arch, that scroll sideways on small screens. */
export function CategoryRow({ categories }: { categories: CategoryTile[] }) {
  return (
    <Section aria-labelledby="categories-title">
      <Container>
        <SectionHeading
          id="categories-title"
          eyebrow="The Pantry"
          title="Shop by"
          italic="Category"
          viewAllHref="/collections/all"
          align="center"
        />
      </Container>

      <RevealGroup
        as="ul"
        className="no-scrollbar mx-auto flex max-w-340 snap-x snap-mandatory gap-5 overflow-x-auto px-6 pb-4 lg:grid lg:grid-cols-8 lg:gap-6 lg:overflow-visible lg:px-10 lg:pb-0"
      >
        {categories.map((category, i) => (
          <RevealItem as="li" key={category.name} className="w-36 shrink-0 snap-start lg:w-auto">
            <Link href={category.href} className="group flex h-full flex-col items-center text-center">
              <span className="relative block aspect-3/4 w-full overflow-hidden rounded-t-full bg-parchment">
                <ProductVisual
                  product={{ image: category.image }}
                  sizes="(min-width: 1024px) 12vw, 9rem"
                  className="object-cover transition-transform duration-[1.6s] ease-luxe group-hover:scale-110"
                />
                <span className="absolute inset-0 bg-navy-ink/10 transition-colors duration-700 group-hover:bg-navy-ink/0" />
                {/* Gold arch outline that settles inward on hover. */}
                <span
                  aria-hidden
                  className="absolute inset-0 rounded-t-full border border-gold-light/0 transition-all duration-700 ease-luxe group-hover:inset-1.5 group-hover:border-gold-light/80"
                />
              </span>
              <span className="mt-4 font-display text-[0.7rem] italic text-gold-ink">{String(i + 1).padStart(2, '0')}</span>
              <span className="mt-1 font-display text-lg leading-tight text-navy transition-colors group-hover:text-gold-ink">
                {category.name}
              </span>
              <span className="mt-1.5 text-[0.62rem] font-medium uppercase tracking-[0.24em] text-muted">
                {category.count} items
              </span>
            </Link>
          </RevealItem>
        ))}
      </RevealGroup>
    </Section>
  )
}
