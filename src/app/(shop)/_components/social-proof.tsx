import { BadgeCheck, Building2, Quote } from 'lucide-react'

import { Container, Section } from '@/components/ui/container'
import { Marquee } from '@/components/ui/marquee'
import { Reveal, RevealGroup, RevealItem } from '@/components/ui/reveal'
import { SectionHeading } from '@/components/ui/section-heading'
import { StarRating } from '@/components/ui/star-rating'
import { brand } from '@/lib/config/brand'

import type { reviews as reviewsData } from '../_data/home'

/** Dashed slot shown until a real partner or publication logo is supplied. */
export function LogoPlaceholder({ label }: { label: string }) {
  return (
    <span className="inline-flex h-11 items-center whitespace-nowrap rounded-xl border-2 border-dashed border-line px-6 text-sm font-medium text-muted">
      {label}
    </span>
  )
}

export function SocialProof({ partners, reviews }: { partners: string[]; reviews: typeof reviewsData }) {
  return (
    <Section aria-labelledby="reviews-title">
      <Container>
        <Reveal className="mb-14 md:mb-20">
          <div className="flex flex-col items-stretch overflow-hidden rounded-4xl border border-line bg-surface shadow-card md:flex-row md:items-center">
            <div className="flex shrink-0 items-center gap-3 border-b border-line px-7 py-5 md:border-b-0 md:border-r md:py-7">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-honey-soft">
                <Building2 aria-hidden strokeWidth={1.6} className="size-5 text-honey-ink" />
              </span>
              <p className="text-sm font-semibold leading-snug text-charcoal">
                Trusted by
                <br className="hidden md:block" /> [partner type]
              </p>
            </div>
            <Marquee
              label="Partners"
              className="flex-1 py-6 md:py-7"
              itemClassName="gap-12 pr-12 md:gap-16 md:pr-16"
              // Repeated so one copy is wider than the widest screen and the loop never shows a gap.
              items={[...partners, ...partners].map((name, i) => (
                <span
                  key={`${name}-${i}`}
                  aria-hidden={i >= partners.length || undefined}
                  className="flex items-center gap-12 md:gap-16"
                >
                  {/* Swap for <Image> logos (greyscale) once partners are confirmed. */}
                  <LogoPlaceholder label={name} />
                  <span aria-hidden className="size-1.5 rotate-45 rounded-xs bg-honey/70" />
                </span>
              ))}
            />
          </div>
        </Reveal>

        <SectionHeading
          id="reviews-title"
          eyebrow={`Rated ${brand.rating} out of 5`}
          title={`${brand.reviewCount} Five-Star Reviews`}
          viewAllHref="/pages/reviews"
          viewAllLabel="Read all reviews"
        />

        <RevealGroup as="ul" className="grid gap-5 md:grid-cols-3">
          {reviews.map((review) => (
            <RevealItem as="li" key={review.product}>
              <figure className="flex h-full flex-col rounded-card bg-surface p-7 shadow-card transition-all duration-300 hover:-translate-y-1 hover:shadow-lift">
                <div className="flex items-center justify-between">
                  <StarRating rating={review.rating} size="md" />
                  <Quote aria-hidden className="size-7 text-honey-soft" fill="currentColor" strokeWidth={0} />
                </div>
                <blockquote className="mt-4 flex-1 font-display text-lg leading-relaxed text-charcoal">
                  “{review.quote}”
                </blockquote>
                <figcaption className="mt-6 border-t border-line pt-4">
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-semibold text-charcoal">
                      {review.name}
                      <span className="font-normal text-muted">, {review.city}</span>
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-forest-soft px-2.5 py-1 text-[0.7rem] font-semibold text-forest">
                      <BadgeCheck aria-hidden className="size-3.5" />
                      Verified Buyer
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-muted">Bought: {review.product}</p>
                </figcaption>
              </figure>
            </RevealItem>
          ))}
        </RevealGroup>
      </Container>
    </Section>
  )
}
