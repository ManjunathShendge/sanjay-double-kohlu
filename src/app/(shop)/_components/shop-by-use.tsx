'use client'

import { ArrowRight, ArrowUpRight } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { useState } from 'react'

import { Container, Section } from '@/components/ui/container'
import { Ornament } from '@/components/ui/ornament'
import { RevealGroup, RevealItem } from '@/components/ui/reveal'
import { SectionHeading } from '@/components/ui/section-heading'
import type { CatalogImage } from '@/features/catalog/model'
import { cn, formatINR } from '@/lib/utils/format'

export interface UseCard {
  label: string
  note: string
  href: string
  image: { src: string; alt: string }
  /** CSS object-position for the photo crop. */
  focus?: string
  count: number
  fromPrice: number
  picks: Array<{ name: string; slug: string; image?: CatalogImage; price: number }>
}

const number = (i: number) => String(i + 1).padStart(2, '0')
const meta = (use: UseCard) => `${use.count} ${use.count === 1 ? 'product' : 'products'} · from ${formatINR(use.fromPrice)}`

/**
 * "Shop by Use": helps shoppers pick the right oil or ghee for the job.
 * Desktop pairs an editorial index with a framed photo that follows the pointer
 * or keyboard focus and shows that use's top picks. Phones get swipeable cards.
 */
export function ShopByUse({ uses }: { uses: UseCard[] }) {
  const [activeIndex, setActiveIndex] = useState(0)
  const active = uses[Math.min(activeIndex, uses.length - 1)]

  return (
    <Section id="shop-by-use" aria-labelledby="uses-title" band className="relative overflow-hidden bg-navy-deep text-white">
      {/* Soft gold glow behind the photo for depth. */}
      <div aria-hidden className="pointer-events-none absolute -right-40 top-1/4 size-160 rounded-full bg-gold/10 blur-3xl" />
      <Container className="relative">
        <SectionHeading
          id="uses-title"
          eyebrow="The right oil for the ritual"
          title="Shop by"
          italic="Use"
          viewAllHref="/collections/all"
          viewAllLabel="All products"
          tone="light"
        />

        {/* Desktop: index + framed photo */}
        <div className="hidden gap-14 lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] xl:gap-20">
          <div className="flex flex-col">
            <p className="max-w-md text-base font-light leading-relaxed text-white/70">
              Every kitchen ritual asks for a different oil. Start with what you are making, and we will show you what suits it best.
            </p>
            <ol className="mt-10 border-t border-white/10">
              {uses.map((use, i) => {
                const isActive = use === active
                return (
                  <li key={use.href} className="border-b border-white/10">
                    <Link
                      href={use.href}
                      onPointerEnter={() => setActiveIndex(i)}
                      onFocus={() => setActiveIndex(i)}
                      aria-describedby={`use-meta-${i}`}
                      className="group/row relative grid grid-cols-[3rem_minmax(0,1fr)_auto] items-center gap-4 py-6 pl-4 pr-2 focus-visible:outline-offset-0"
                    >
                      {/* Gold rule that grows in on the active row. */}
                      <span aria-hidden className={cn('absolute inset-y-4 left-0 w-px origin-top bg-gold transition-transform duration-500 ease-luxe', isActive ? 'scale-y-100' : 'scale-y-0')} />
                      <span className={cn('font-display text-lg italic transition-colors duration-500', isActive ? 'text-gold-light' : 'text-white/40')}>{number(i)}</span>
                      <span className="min-w-0">
                        <span className={cn('block font-display text-3xl font-light leading-tight transition-colors duration-500 xl:text-4xl', isActive ? 'text-gold-light' : 'text-white')}>
                          {use.label}
                        </span>
                        <span id={`use-meta-${i}`} className="mt-1.5 block text-sm text-white/60">
                          {use.note} <span aria-hidden className="mx-1.5 text-gold/60">·</span> {meta(use)}
                        </span>
                      </span>
                      <span aria-hidden className={cn('grid size-11 place-items-center rounded-full border transition-all duration-500 ease-luxe', isActive ? 'rotate-45 border-gold bg-gold text-navy-ink' : 'border-white/25 text-white/80')}>
                        <ArrowUpRight className="size-4" />
                      </span>
                    </Link>
                  </li>
                )
              })}
            </ol>
          </div>

          <div className="relative min-h-152 self-stretch">
            {/* All photos stay mounted and cross-fade, so switching never flashes. */}
            <div className="absolute inset-0 overflow-hidden rounded-card shadow-lift">
              {uses.map((use) => (
                <Image
                  key={use.href}
                  src={use.image.src}
                  alt=""
                  fill
                  sizes="(min-width: 1360px) 700px, 50vw"
                  style={use.focus ? { objectPosition: use.focus } : undefined}
                  className={cn('object-cover transition-[opacity,transform] duration-1000 ease-luxe motion-reduce:transition-none', use === active ? 'scale-100 opacity-100' : 'scale-105 opacity-0')}
                />
              ))}
              <div aria-hidden className="absolute inset-0 bg-linear-to-t from-navy-ink via-navy-ink/40 to-navy-ink/10" />
              <div aria-hidden className="absolute inset-4 border border-gold-light/40" />
            </div>

            <div aria-live="polite" className="absolute inset-x-10 top-10 flex items-start justify-between gap-6">
              <div>
                <p className="text-eyebrow uppercase tracking-[0.28em] text-gold-light">Chosen for</p>
                <p className="mt-2 font-display text-4xl font-light italic text-white">{active.label}</p>
              </div>
              <span aria-hidden className="pr-2 pt-1 font-display text-5xl font-light italic leading-none text-gold-light/35">{number(uses.indexOf(active))}</span>
            </div>

            <div className="absolute inset-x-10 bottom-10 border border-white/15 bg-navy-ink/55 p-6 backdrop-blur-md">
              <div className="flex items-center justify-between gap-4">
                <p className="text-eyebrow uppercase tracking-[0.28em] text-gold-light">Top picks</p>
                <Ornament tone="light" className="hidden xl:flex" />
              </div>
              <ul className="mt-4 divide-y divide-white/10">
                {active.picks.map((pick) => (
                  <li key={pick.slug}>
                    <Link href={`/products/${pick.slug}`} className="group/pick flex min-h-14 items-center gap-4 py-2.5">
                      <span className="relative size-12 shrink-0 overflow-hidden rounded-card bg-parchment">
                        {pick.image && <Image src={pick.image.src} alt="" fill sizes="48px" className="object-cover" />}
                      </span>
                      <span className="min-w-0 flex-1 truncate font-display text-xl text-white transition-colors group-hover/pick:text-gold-light">{pick.name}</span>
                      <span className="shrink-0 text-sm text-white/70">from {formatINR(pick.price)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
              <Link href={active.href} className="mt-5 inline-flex min-h-11 items-center gap-3 border-b border-gold/60 text-label uppercase tracking-[0.2em] text-gold-light transition-colors hover:border-gold-light hover:text-white">
                Shop {active.label} <ArrowRight aria-hidden className="size-4" />
              </Link>
            </div>
          </div>
        </div>

        {/* Phones and tablets: swipeable cards */}
        <RevealGroup as="ul" className="no-scrollbar -mx-5 flex snap-x snap-mandatory scroll-px-5 gap-4 overflow-x-auto px-5 pb-2 sm:-mx-8 sm:scroll-px-8 sm:px-8 lg:hidden">
          {uses.map((use, i) => (
            <RevealItem as="li" key={use.href} className="w-[78vw] max-w-84 shrink-0 snap-start">
              <Link href={use.href} className="group/card relative block aspect-3/4 overflow-hidden rounded-card">
                <Image
                  src={use.image.src}
                  alt=""
                  fill
                  sizes="(min-width: 640px) 336px, 78vw"
                  style={use.focus ? { objectPosition: use.focus } : undefined}
                  className="object-cover transition-transform duration-1000 ease-luxe group-hover/card:scale-105"
                />
                <span aria-hidden className="absolute inset-0 bg-linear-to-t from-navy-ink via-navy-ink/35 to-transparent" />
                <span aria-hidden className="absolute inset-3 border border-gold-light/35" />
                <span className="absolute left-7 top-7 font-display text-lg italic text-gold-light">{number(i)}</span>
                <span aria-hidden className="absolute right-6 top-6 grid size-11 place-items-center rounded-full border border-white/40 text-white">
                  <ArrowUpRight className="size-4" />
                </span>
                <span className="absolute inset-x-7 bottom-7 block">
                  <span className="block font-display text-3xl font-light leading-tight text-white">{use.label}</span>
                  <span className="mt-1.5 block text-sm text-white/75">{use.note}</span>
                  <span className="mt-4 block border-t border-white/20 pt-3 text-xs uppercase tracking-[0.16em] text-gold-light">{meta(use)}</span>
                </span>
              </Link>
            </RevealItem>
          ))}
        </RevealGroup>
      </Container>
    </Section>
  )
}
