'use client'

import { motion } from 'framer-motion'
import Link from 'next/link'
import { useEffect, useState } from 'react'

import { ButtonLink } from '@/components/ui/button'
import { Container, Section } from '@/components/ui/container'
import { Honeycomb } from '@/components/ui/patterns'
import { ProductArt } from '@/components/ui/product-art'
import { Reveal, RevealGroup, RevealItem } from '@/components/ui/reveal'
import { SectionHeading } from '@/components/ui/section-heading'
import { AddToCartButton } from '@/features/catalog/components/add-to-cart-button'
import { ProductVisual } from '@/features/catalog/components/product-visual'
import { discountPercent, formatINR } from '@/lib/utils/format'

import type { Deal } from '../_data/home'

export function DealsOfTheDay({ deals }: { deals: Deal[] }) {
  return (
    <Section aria-labelledby="deals-title">
      <Container>
        <SectionHeading id="deals-title" eyebrow="Ends at midnight" title="Deals of the Day" viewAllHref="/collections/deals" />

        <div className="grid gap-5 lg:grid-cols-[0.9fr_1.6fr]">
          <Reveal className="relative flex min-h-[26rem] flex-col overflow-hidden rounded-card bg-forest p-8 text-white md:p-10">
            <Honeycomb tone="white" className="opacity-60 mask-[linear-gradient(to_bottom,black,transparent_75%)]" />
            <div className="relative z-10">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-honey">Today only</p>
              <h3 className="mt-3 max-w-xs font-display text-3xl font-medium leading-tight md:text-4xl">
                Bring Nature Into Your Kitchen
              </h3>
              <Countdown />
              <ButtonLink href="/collections/deals" className="mt-7">
                Shop Today&apos;s Deals
              </ButtonLink>
            </div>
            <div className="pointer-events-none relative mt-auto flex items-end justify-end gap-2 pt-6" aria-hidden>
              <motion.div
                className="w-[38%]"
                initial={{ y: 40, opacity: 0 }}
                whileInView={{ y: 0, opacity: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.8, delay: 0.2 }}
              >
                <ProductArt art={{ kind: 'bottle', fill: '#C98B1E', label: 'Mustard' }} title="" />
              </motion.div>
              <motion.div
                className="w-[44%]"
                initial={{ y: 60, opacity: 0 }}
                whileInView={{ y: 0, opacity: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.8, delay: 0.35 }}
              >
                <ProductArt art={{ kind: 'ghee', fill: '#F2D88C', label: 'Desi Ghee' }} title="" />
              </motion.div>
            </div>
          </Reveal>

          <RevealGroup as="ul" className="grid gap-4 sm:grid-cols-2">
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
    <article className="group flex h-full gap-4 rounded-card bg-surface p-4 shadow-card transition-all duration-300 hover:-translate-y-1 hover:shadow-lift">
      <Link
        href={`/products/${product.slug}`}
        tabIndex={-1}
        aria-hidden
        className="relative aspect-square w-28 shrink-0 self-start overflow-hidden rounded-xl bg-honey-wash p-2 sm:w-32"
      >
        <span className="relative block h-full w-full transition-transform duration-500 group-hover:scale-105">
          <ProductVisual product={product} sizes="128px" />
        </span>
        {discount > 0 ? (
          <span className="absolute left-1.5 top-1.5 rounded-full bg-terracotta-ink px-2 py-0.5 text-[0.65rem] font-semibold text-white">
            -{discount}%
          </span>
        ) : null}
      </Link>

      <div className="flex min-w-0 flex-1 flex-col">
        <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-charcoal">
          <Link href={`/products/${product.slug}`} className="hover:text-forest">
            {product.name}
            <span className="font-normal text-muted"> · {product.size}</span>
          </Link>
        </h3>
        <p className="mt-1.5 flex items-baseline gap-2">
          <span className="font-bold text-charcoal">{formatINR(product.price)}</span>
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
            className="h-2 overflow-hidden rounded-full bg-honey-soft"
          >
            <motion.div
              className="h-full rounded-full bg-terracotta"
              initial={{ width: 0 }}
              whileInView={{ width: `${pct}%` }}
              viewport={{ once: true }}
              transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1], delay: 0.2 }}
            />
          </div>
          <p className="mt-1.5 text-xs text-muted">
            Sold: <span className="font-semibold text-charcoal">{sold}</span>/{total}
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
    { label: 'Days', value: total === null ? null : Math.floor(total / 86400) },
    { label: 'Hours', value: total === null ? null : Math.floor((total % 86400) / 3600) },
    { label: 'Mins', value: total === null ? null : Math.floor((total % 3600) / 60) },
    { label: 'Secs', value: total === null ? null : total % 60 },
  ]

  return (
    <div className="mt-6">
      <p className="sr-only" aria-live="off">
        {total === null ? '' : `Deals end in ${parts[1].value} hours and ${parts[2].value} minutes`}
      </p>
      <ol aria-hidden className="flex gap-1.5 sm:gap-2.5">
        {parts.map((part, i) => (
          <li key={part.label} className="flex items-center gap-1.5 sm:gap-2.5">
            <span className="flex w-[3.4rem] flex-col items-center rounded-xl bg-white/10 py-2.5 ring-1 ring-white/15 sm:w-16">
              <span className="font-display text-xl font-medium tabular-nums sm:text-2xl">
                {part.value === null ? '--' : String(part.value).padStart(2, '0')}
              </span>
              <span className="text-[0.6rem] uppercase tracking-[0.12em] text-white/70">{part.label}</span>
            </span>
            {i < parts.length - 1 ? <span className="font-display text-lg text-honey sm:text-xl">:</span> : null}
          </li>
        ))}
      </ol>
    </div>
  )
}
