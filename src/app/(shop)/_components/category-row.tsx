'use client'

import { motion, useReducedMotion, useScroll, useSpring, useTransform, type MotionValue } from 'framer-motion'
import Link from 'next/link'
import { useRef } from 'react'

import { Container, Section } from '@/components/ui/container'
import { RevealGroup, RevealItem } from '@/components/ui/reveal'
import { SectionHeading } from '@/components/ui/section-heading'
import { ProductVisual } from '@/features/catalog/components/product-visual'
import type { CatalogImage } from '@/features/catalog/model'
import { useIsDesktop } from '@/hooks/use-is-desktop'

type CategoryTile = { name: string; href: string; count: number; image?: CatalogImage }

/**
 * Arched photo tiles, echoing the temple arch. On desktop the arches start gathered
 * in the centre like a fanned hand of cards and deal out into the row as the section
 * scrolls in; each photo then rises through its arch and the labels settle last.
 * Phones keep a swipeable row. Reduced motion shows the finished row.
 */
export function CategoryRow({ categories }: { categories: CategoryTile[] }) {
  const rowRef = useRef<HTMLDivElement>(null)
  const isDesktop = useIsDesktop()
  const reduceMotion = useReducedMotion() ?? false
  const { scrollYProgress } = useScroll({ target: rowRef, offset: ['start 95%', 'start 35%'] })
  const progress = useSpring(scrollYProgress, { stiffness: 100, damping: 24, mass: 0.5 })
  const animate = isDesktop && !reduceMotion

  return (
    <Section aria-labelledby="categories-title" className="overflow-x-clip">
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

      <div ref={rowRef}>
      {isDesktop ? (
        <ul
          className="mx-auto grid max-w-340 gap-6 px-14 xl:gap-8"
          // One column per category, so any count fills the row evenly.
          style={{ gridTemplateColumns: `repeat(${categories.length}, minmax(0, 1fr))` }}
        >
          {categories.map((category, i) => (
            <FanTile key={category.href} category={category} index={i} total={categories.length} progress={progress} animate={animate} />
          ))}
        </ul>
      ) : (
        <RevealGroup as="ul" className="no-scrollbar flex snap-x snap-mandatory scroll-px-5 gap-5 overflow-x-auto px-5 pb-4 sm:scroll-px-8 sm:px-8">
          {categories.map((category, i) => (
            <RevealItem as="li" key={category.href} className="w-38 shrink-0 snap-start">
              <TileContent category={category} index={i} />
            </RevealItem>
          ))}
        </RevealGroup>
      )}
      </div>
    </Section>
  )
}

function FanTile({
  category, index, total, progress, animate,
}: {
  category: CategoryTile
  index: number
  total: number
  progress: MotionValue<number>
  animate: boolean
}) {
  // Distance from the centre of the row, in tiles. The fan pivots around the middle.
  const offset = index - (total - 1) / 2
  // Start: gathered near the centre, overlapping, tilted like a hand of cards.
  const x = useTransform(progress, [0, 0.75], [`${-offset * 82}%`, '0%'])
  const y = useTransform(progress, [0, 0.75], [`${18 + Math.abs(offset) * 6}%`, '0%'])
  const rotate = useTransform(progress, [0, 0.75], [offset * 7, 0])
  const scale = useTransform(progress, [0, 0.75], [0.86, 1])
  const opacity = useTransform(progress, [0, 0.2], [0, 1])
  // The photo rises up through the arch once the card has been dealt.
  const imageClip = useTransform(progress, [0.35, 0.85], ['inset(100% 0% 0% 0%)', 'inset(0% 0% 0% 0%)'])
  const labelOpacity = useTransform(progress, [0.7, 1], [0, 1])
  const labelY = useTransform(progress, [0.7, 1], [14, 0])

  return (
    <motion.li
      style={animate ? { x, y, rotate, scale, opacity, zIndex: total - Math.round(Math.abs(offset)) } : undefined}
      className="relative origin-bottom will-change-transform"
    >
      <TileContent
        category={category}
        index={index}
        imageStyle={animate ? { clipPath: imageClip } : undefined}
        labelStyle={animate ? { opacity: labelOpacity, y: labelY } : undefined}
      />
    </motion.li>
  )
}

function TileContent({
  category, index, imageStyle, labelStyle,
}: {
  category: CategoryTile
  index: number
  imageStyle?: { clipPath: MotionValue<string> }
  labelStyle?: { opacity: MotionValue<number>; y: MotionValue<number> }
}) {
  return (
    <Link href={category.href} className="group flex h-full flex-col items-center text-center">
      {/* Parchment arch stays visible while the photo rises through it. */}
      <span className="relative block aspect-3/4 w-full overflow-hidden rounded-t-full bg-parchment shadow-card ring-1 ring-gold/25">
        <motion.span style={imageStyle} className="absolute inset-0 block">
          <ProductVisual
            product={{ image: category.image }}
            sizes="(min-width: 1024px) 14vw, 10rem"
            className="object-cover transition-transform duration-[1.6s] ease-luxe group-hover:scale-110"
          />
          <span className="absolute inset-0 bg-linear-to-t from-navy-ink/25 via-transparent to-transparent transition-opacity duration-700 group-hover:opacity-0" />
        </motion.span>
        {/* Gold arch outline that settles inward on hover. */}
        <span
          aria-hidden
          className="absolute inset-0 rounded-t-full border border-gold-light/0 transition-all duration-700 ease-luxe group-hover:inset-2 group-hover:border-gold-light/90"
        />
      </span>
      <motion.span style={labelStyle} className="flex flex-col items-center">
        <span className="mt-5 flex items-center gap-2 font-display text-label italic text-gold-ink">
          <span aria-hidden className="h-px w-4 bg-gold/50 transition-all duration-500 group-hover:w-7" />
          {String(index + 1).padStart(2, '0')}
          <span aria-hidden className="h-px w-4 bg-gold/50 transition-all duration-500 group-hover:w-7" />
        </span>
        {/* Two-line slot keeps every count on the same baseline. */}
        <span className="mt-2 flex min-h-[2.5em] items-center font-display text-xl leading-tight text-balance text-navy transition-colors group-hover:text-gold-ink">
          {category.name}
        </span>
        <span className="mt-1.5 text-micro font-medium uppercase tracking-[0.24em] text-muted">
          {category.count} {category.count === 1 ? 'item' : 'items'}
        </span>
      </motion.span>
    </Link>
  )
}
