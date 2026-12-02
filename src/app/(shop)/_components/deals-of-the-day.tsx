'use client'

import { motion } from 'framer-motion'
import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useState } from 'react'

import { ButtonLink } from '@/components/ui/button'
import { Container, Section } from '@/components/ui/container'
import { Reveal, RevealGroup, RevealItem, luxeEase } from '@/components/ui/reveal'
import { SectionHeading } from '@/components/ui/section-heading'
import { AddToCartButton } from '@/features/catalog/components/add-to-cart-button'
import { ProductVisual } from '@/features/catalog/components/product-visual'
import { discountPercent, formatINR } from '@/lib/utils/format'

import { photos, type Deal } from '../_data/home'

export function DealsOfTheDay({ deals }: { deals: Deal[] }) {
  return (
    <Section aria-labelledby="deals-title">
      <Container>
        <SectionHeading id="deals-title" eyebrow="Ends at midnight" title="Deals of" italic="the Day" viewAllHref="/collections/deals" />

        <div className="grid gap-6 lg:grid-cols-[0.9fr_1.6fr]">
          <Reveal className="grain relative isolate flex min-h-120 flex-col overflow-hidden rounded-card bg-navy-ink p-9 text-white md:p-12">
            <Image src={photos.spices.src} alt="" fill sizes="(min-width: 1024px) 36vw, 100vw" className="-z-20 object-cover" />
            <div aria-hidden className="absolute inset-0 -z-10 bg-linear-to-b from-navy-ink/95 via-navy-ink/75 to-navy-ink/40" />
            <span aria-hidden className="pointer-events-none absolute inset-4 border border-gold-light/25 md:inset-5" />
            <div className="relative">
              <p className="text-[0.68rem] font-medium uppercase tracking-[0.32em] text-gold-light">Today only</p>
              <h3 className="mt-4 max-w-xs font-display text-4xl font-light leading-[1.05] md:text-5xl">
                The Kohlu&apos;s <em className="text-gold-light">Finest,</em> for Less
              </h3>
              <Countdown />
            </div>
            <ButtonLink href="/collections/deals" className="relative mt-auto w-fit">
              Shop Today&apos;s Deals
            </ButtonLink>
          </Reveal>

          <RevealGroup as="ul" className="grid gap-5 sm:grid-cols-2">
            {deals.map((deal) => (
              <RevealItem as="li" key={deal.product.id}>
                <DealCard deal={deal} />
              </RevealItem>
            ))}
          </RevealGroup>
        </div>
      </Container>
    </Section>
  )
}

function DealCard({ deal }: { deal: Deal }) {
  const { product, sold, total } = deal
  const pct = Math.round((sold / total) * 100)
  const discount = discountPercent(product.price, product.mrp)

  return (
    <article className="group flex h-full gap-5 rounded-card border border-line bg-surface p-4 transition-[border-color,box-shadow] duration-500 hover:border-gold/50 hover:shadow-lift">
      <Link
        href={`/products/${product.slug}`}
        tabIndex={-1}
        aria-hidden
        className="relative aspect-4/5 w-28 shrink-0 self-stretch overflow-hidden rounded-card bg-parchment sm:w-32"
      >
        <ProductVisual product={product} sizes="128px" className="transition-transform duration-[1.6s] ease-luxe group-hover:scale-110" />
        {discount > 0 ? (
          <span className="absolute left-2 top-2 bg-crimson px-1.5 py-0.5 text-[0.6rem] font-medium uppercase tracking-[0.14em] text-white">
            -{discount}%
          </span>
        ) : null}
      </Link>

      <div className="flex min-w-0 flex-1 flex-col py-1">
        <p className="text-[0.6rem] font-medium uppercase tracking-[0.26em] text-gold-ink">{product.categoryLabel}</p>
        <h3 className="mt-1.5 line-clamp-2 font-display text-xl leading-tight text-navy">
          <Link href={`/products/${product.slug}`} className="hover:text-gold-ink">
            {product.name}
          </Link>
        </h3>
        <p className="mt-0.5 text-xs text-muted">{product.size}</p>
        <p className="mt-2 flex items-baseline gap-2">
          <span className="font-medium text-ink">{formatINR(product.price)}</span>
          <span className="text-xs text-muted line-through">
            <span className="sr-only">MRP </span>
            {formatINR(product.mrp)}
          </span>
        </p>

        <div className="mt-3">
          <div
            role="progressbar"
            aria-label={`${product.name} stock sold`}
            aria-valuenow={sold}
            aria-valuemin={0}
            aria-valuemax={total}
            className="h-px bg-line"
          >
            <motion.div
              className="-mt-px h-0.75 bg-linear-to-r from-gold to-crimson"
              initial={{ width: 0 }}
              whileInView={{ width: `${pct}%` }}
              viewport={{ once: true }}
              transition={{ duration: 1.6, ease: luxeEase, delay: 0.2 }}
            />
          </div>
          <p className="mt-2 text-[0.68rem] uppercase tracking-[0.16em] text-muted">
            Sold <span className="font-medium text-ink">{sold}</span> of {total}
          </p>
        </div>

        <div className="mt-auto pt-3">
          <AddToCartButton sku={product.sku} productName={product.name} compact />
        </div>
      </div>
    </article>
  )
}

/** Counts down to midnight in India (IST, UTC+5:30, no daylight saving). */
function Countdown() {
  const [remaining, setRemaining] = useState<number | null>(null)

  useEffect(() => {
    const IST_OFFSET = 5.5 * 60 * 60 * 1000
    const DAY = 24 * 60 * 60 * 1000
    const tick = () => setRemaining(DAY - ((Date.now() + IST_OFFSET) % DAY))
    tick()
    const timer = setInterval(tick, 1000)
    return () => clearInterval(timer)
  }, [])

  const total = remaining === null ? null : Math.floor(remaining / 1000)
  const parts = [
    { label: 'Hours', value: total === null ? null : Math.floor(total / 3600) },
    { label: 'Minutes', value: total === null ? null : Math.floor((total % 3600) / 60) },
    { label: 'Seconds', value: total === null ? null : total % 60 },
  ]

  return (
    <div className="mt-9">
      <p className="sr-only" aria-live="off">
        {total === null ? '' : `Deals end in ${parts[0].value} hours and ${parts[1].value} minutes`}
      </p>
      <ol aria-hidden className="flex items-start gap-3 sm:gap-5">
        {parts.map((part, i) => (
          <li key={part.label} className="flex items-start gap-3 sm:gap-5">
            <span className="flex flex-col items-center">
              <span className="relative block h-[3.6rem] overflow-hidden font-display text-6xl font-light leading-none tabular-nums text-white">
                {/* Each new value slides up into place. */}
                <motion.span
                  key={part.value ?? 'empty'}
                  className="block"
                  initial={{ y: '60%', opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ duration: 0.5, ease: luxeEase }}
                >
                  {part.value === null ? '--' : String(part.value).padStart(2, '0')}
                </motion.span>
              </span>
              <span className="mt-2 text-[0.6rem] uppercase tracking-[0.28em] text-gold-light">{part.label}</span>
            </span>
            {i < parts.length - 1 ? <span className="font-display text-5xl font-light leading-none text-gold/70">:</span> : null}
          </li>
        ))}
      </ol>
    </div>
  )
}
