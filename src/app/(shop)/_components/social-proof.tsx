import { BadgeCheck } from 'lucide-react'

import { Container, Section } from '@/components/ui/container'
import { Marquee } from '@/components/ui/marquee'
import { Reveal, RevealGroup, RevealItem } from '@/components/ui/reveal'
import { SectionHeading } from '@/components/ui/section-heading'
import { StarRating } from '@/components/ui/star-rating'
import { brand } from '@/lib/config/brand'

import type { reviews as reviewsData } from '../_data/home'

/** Slot shown until a real partner or publication logo is supplied. */
export function LogoPlaceholder({ label }: { label: string }) {
  return (
    <span className="inline-flex h-11 items-center whitespace-nowrap font-display text-xl italic text-muted/70">{label}</span>
  )
}

export function SocialProof({ partners, reviews }: { partners: string[]; reviews: typeof reviewsData }) {
  return (
    <Section aria-labelledby="reviews-title" band className="bg-parchment/60">
      <Container>
        <SectionHeading
          id="reviews-title"
          eyebrow={`Rated ${brand.rating} out of 5`}
          title={`${brand.reviewCount}`}
          italic="Five-Star Reviews"
          viewAllHref="/pages/reviews"
          viewAllLabel="Read all reviews"
          align="center"
        />

        <RevealGroup as="ul" className="grid gap-6 md:grid-cols-3">
          {reviews.map((review, i) => (
            <RevealItem as="li" key={review.product}>
              <figure className="group relative flex h-full flex-col bg-surface px-8 pb-8 pt-14 transition-[transform,box-shadow] duration-700 ease-luxe hover:-translate-y-1.5 hover:shadow-lift md:px-10">
                {/* Oversized gold quotation mark. */}
                <span aria-hidden className="absolute left-7 top-2 font-display text-8xl leading-none text-gold/30 transition-colors duration-700 group-hover:text-gold/60">
                  “
                </span>
                <StarRating rating={review.rating} size="md" />
                <blockquote className="mt-5 flex-1 font-display text-[1.35rem] font-light italic leading-relaxed text-navy">
                  {review.quote}
                </blockquote>
                <figcaption className="mt-8 border-t border-line pt-5">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm font-medium text-ink">
                      {review.name}
                      <span className="font-light text-muted">, {review.city}</span>
                    </span>
                    <span className="inline-flex items-center gap-1 text-[0.6rem] font-medium uppercase tracking-[0.16em] text-gold-ink">
                      <BadgeCheck aria-hidden className="size-3.5" />
                      Verified
                    </span>
                  </div>
                  <p className="mt-1 text-xs tracking-wide text-muted">Bought: {review.product}</p>
                </figcaption>
                <span aria-hidden className="absolute right-8 top-6 font-display text-sm italic text-muted/60">
                  {String(i + 1).padStart(2, '0')}
                </span>
              </figure>
            </RevealItem>
          ))}
        </RevealGroup>

        <Reveal className="mt-20 flex flex-col items-center gap-6 md:flex-row md:gap-10">
          <p className="shrink-0 text-[0.65rem] font-medium uppercase tracking-[0.3em] text-muted">Trusted by [partner type]</p>
          <Marquee
            label="Partners"
            className="w-full flex-1"
            itemClassName="gap-14 pr-14 md:gap-20 md:pr-20"
            // Repeated so one copy is wider than the widest screen and the loop never shows a gap.
            items={[...partners, ...partners].map((name, i) => (
              <span key={`${name}-${i}`} aria-hidden={i >= partners.length || undefined} className="flex items-center gap-14 md:gap-20">
                {/* Swap for <Image> logos (monochrome) once partners are confirmed. */}
                <LogoPlaceholder label={name} />
                <span aria-hidden className="size-1.5 rotate-45 bg-gold" />
              </span>
            ))}
          />
        </Reveal>
      </Container>
    </Section>
  )
}
