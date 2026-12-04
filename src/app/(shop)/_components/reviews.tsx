'use client'

import { animate, motion, useInView } from 'framer-motion'
import { Star } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import { Container, Section } from '@/components/ui/container'
import { Marquee } from '@/components/ui/marquee'
import { Reveal, luxeEase } from '@/components/ui/reveal'

export interface HomeReview {
  _id: string
  name: string
  location: string | null
  rating: number
  quote: string
  product: string | null
}

function Stars({ rating, size = 'size-4' }: { rating: number; size?: string }) {
  return (
    <span className="flex gap-0.5" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} aria-hidden className={`${size} ${n <= rating ? 'fill-gold text-gold' : 'fill-line text-line'}`} />
      ))}
    </span>
  )
}

/** Counts up to the average once it scrolls into view. */
function CountUp({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true })
  const [shown, setShown] = useState(0)
  useEffect(() => {
    if (!inView) return
    const controls = animate(0, value, { duration: 1.4, ease: luxeEase, onUpdate: setShown })
    return () => controls.stop()
  }, [inView, value])
  return <span ref={ref}>{shown.toFixed(1)}</span>
}

/** Real customer reviews from Studio. Renders nothing until there is at least one. */
export function Reviews({ reviews, sample = false }: { reviews: HomeReview[]; sample?: boolean }) {
  if (!reviews.length) return null
  const average = reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length

  const cards = reviews.map((review) => (
    <figure key={review._id} className="group relative mx-3 flex h-full w-[min(22rem,80vw)] flex-col rounded-xl border border-line bg-surface p-7 transition-[transform,box-shadow,border-color] duration-700 ease-luxe hover:-translate-y-1.5 hover:border-gold/50 hover:shadow-lift">
      <span aria-hidden className="absolute right-6 top-2 font-display text-7xl leading-none text-gold/25 transition-colors duration-700 group-hover:text-gold/50">”</span>
      <Stars rating={review.rating} />
      <blockquote className="mt-4 flex-1 whitespace-normal font-display text-xl leading-snug text-navy">{review.quote}</blockquote>
      <figcaption className="mt-6 flex items-center gap-3 border-t border-line pt-4">
        <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full bg-navy font-display text-lg text-gold-light">{review.name.trim().charAt(0)}</span>
        <span className="min-w-0 text-sm">
          <span className="block font-medium text-navy">{review.name}{review.location && <span className="font-normal text-muted"> · {review.location}</span>}</span>
          {review.product && <span className="block truncate text-xs text-muted">{review.product}</span>}
        </span>
      </figcaption>
    </figure>
  ))

  return (
    <Section aria-labelledby="reviews-title" band className="overflow-hidden bg-parchment/50">
      <Container>
        <Reveal className="mb-12 flex flex-col items-center text-center">
          {sample && (
            <p className="mb-6 rounded-full border border-crimson/30 bg-crimson/5 px-4 py-1.5 text-xs font-medium text-crimson">
              Sample reviews: shown in development only. Add real reviews in Studio.
            </p>
          )}
          <p className="text-eyebrow font-medium uppercase tracking-[0.3em] text-gold-ink">What customers say</p>
          <h2 id="reviews-title" className="mt-4 font-display text-5xl font-light text-navy md:text-6xl">
            <CountUp value={average} /> <em className="text-gold-ink">out of 5</em>
          </h2>
          <motion.div
            className="mt-4 origin-left"
            initial={{ clipPath: 'inset(0 100% 0 0)' }}
            whileInView={{ clipPath: 'inset(0 0% 0 0)' }}
            viewport={{ once: true }}
            transition={{ duration: 1.2, ease: luxeEase, delay: 0.3 }}
          >
            <Stars rating={Math.round(average)} size="size-6" />
          </motion.div>
          <p className="mt-3 text-sm text-muted">From {reviews.length} customer {reviews.length === 1 ? 'review' : 'reviews'}</p>
        </Reveal>
      </Container>
      {reviews.length >= 3 ? (
        <Marquee items={cards} label="Customer reviews" slow itemClassName="items-stretch" />
      ) : (
        <Container><ul className="flex flex-wrap justify-center gap-y-6">{cards.map((card, i) => <li key={i}>{card}</li>)}</ul></Container>
      )}
    </Section>
  )
}
