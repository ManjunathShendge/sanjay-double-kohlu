'use client'

import { motion, useReducedMotion, useScroll, useSpring, useTransform, type MotionValue } from 'framer-motion'
import { ArrowRight } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { useRef, useSyncExternalStore } from 'react'

import { Container, Section } from '@/components/ui/container'
import { SectionHeading } from '@/components/ui/section-heading'
import { cn } from '@/lib/utils/format'

import { photos } from '../_data/home'

interface Promo {
  eyebrow: string
  title: string
  italic: string
  text: string
  cta: string
  href: string
  image: { src: string; alt: string }
}

const promos: Promo[] = [
  {
    eyebrow: 'Our Signature',
    title: 'Kachi Ghani Mustard Oil,',
    italic: 'from ₹249',
    text: 'Pressed slowly in a kohlu so the oil keeps its natural pungency, colour and aroma. The heart of every tadka.',
    cta: 'Shop Mustard Oil',
    href: '/collections/mustard-oil',
    image: photos.bubbles,
  },
  {
    eyebrow: 'Pure Desi Ghee',
    title: 'Slow-Cooked,',
    italic: 'Small Batches',
    text: 'Golden, grainy ghee with the aroma of home-made.',
    cta: 'Shop Desi Ghee',
    href: '/collections/desi-ghee',
    image: photos.ghee,
  },
  {
    eyebrow: 'Bulk Tins',
    title: 'For Kitchens',
    italic: '& Shops',
    text: 'Better value on 5 L and 15 L tins for restaurants, caterers and retailers.',
    cta: 'Shop Bulk Tins',
    href: '/collections/bulk-tins',
    image: photos.press,
  },
  {
    eyebrow: 'Gift Packs',
    title: 'Gifts That',
    italic: 'Feel Like Home',
    text: 'Ready-to-gift boxes of our kitchen favourites.',
    cta: 'Shop Gifts',
    href: '/collections/gift-packs',
    image: photos.hamper,
  },
]

/** Desktop grid placement for 1–4 tiles on a 12-column, two-row grid. */
const layouts: Record<number, string[]> = {
  1: ['lg:col-span-12 lg:row-span-2'],
  2: ['lg:col-span-7 lg:row-span-2', 'lg:col-span-5 lg:row-span-2'],
  3: ['lg:col-span-7 lg:row-span-2', 'lg:col-span-5', 'lg:col-span-5'],
  4: ['lg:col-span-6 lg:row-span-2', 'lg:col-span-6', 'lg:col-span-3', 'lg:col-span-3'],
}

/**
 * Where each tile starts before it flies into place. Desktop tiles converge from
 * different directions as the section scrolls in; phones get a gentler version.
 */
const scatter = [
  { x: '-22%', y: '14%', rotate: -7, scale: 0.8 },
  { x: '26%', y: '-18%', rotate: 6, scale: 0.84 },
  { x: '-12%', y: '38%', rotate: -9, scale: 0.78 },
  { x: '34%', y: '30%', rotate: 10, scale: 0.78 },
]
const mobileScatter = (i: number) => ({ x: i % 2 ? '14%' : '-14%', y: '18%', rotate: i % 2 ? 4 : -4, scale: 0.9 })

function useIsDesktop() {
  return useSyncExternalStore(
    (notify) => {
      const query = window.matchMedia('(min-width: 1024px)')
      query.addEventListener('change', notify)
      return () => query.removeEventListener('change', notify)
    },
    () => window.matchMedia('(min-width: 1024px)').matches,
    () => true,
  )
}

/**
 * Featured collections as a bento grid that assembles itself on scroll: tiles start
 * scattered and tilted, then glide and lock into the grid; photos drift inside their
 * frames and the gold frames draw in last. Reduced motion shows the finished grid.
 */
export function PromoBento({ collectionSlugs = [] }: { collectionSlugs?: string[] }) {
  const availablePromos = promos.filter((promo) => collectionSlugs.includes(promo.href.split('/').pop() ?? '')).slice(0, 4)
  const gridRef = useRef<HTMLDivElement>(null)
  const reduceMotion = useReducedMotion() ?? false
  const isDesktop = useIsDesktop()

  // 0 when the grid enters the bottom of the screen, 1 once its top reaches 30% from the top.
  const { scrollYProgress: assemble } = useScroll({ target: gridRef, offset: ['start 95%', 'start 30%'] })
  const assembleSmooth = useSpring(assemble, { stiffness: 110, damping: 26, mass: 0.4 })
  // Slow photo drift across the whole time the grid is on screen.
  const { scrollYProgress: drift } = useScroll({ target: gridRef, offset: ['start end', 'end start'] })

  if (!availablePromos.length) return null
  const layout = layouts[availablePromos.length]

  return (
    <Section aria-labelledby="featured-title" className="overflow-x-clip">
      <Container>
        <SectionHeading id="featured-title" eyebrow="Featured collections" title="Pressed with" italic="patience" align="center" />
        <div
          ref={gridRef}
          className="grid gap-5 lg:grid-cols-12 lg:grid-rows-[minmax(21rem,auto)_minmax(21rem,auto)] lg:gap-6"
        >
          {availablePromos.map((promo, i) => (
            <PromoTile
              key={promo.href}
              promo={promo}
              index={i}
              large={i === 0}
              compact={availablePromos.length === 4 && i >= 2}
              className={layout[i]}
              sharedProgress={isDesktop ? assembleSmooth : undefined}
              drift={drift}
              animate={!reduceMotion}
            />
          ))}
        </div>
      </Container>
    </Section>
  )
}

function PromoTile({
  promo, index, large, compact, className, sharedProgress, drift, animate,
}: {
  promo: Promo
  index: number
  large: boolean
  compact: boolean
  className?: string
  /** Desktop: every tile follows the grid's progress so they assemble together. */
  sharedProgress?: MotionValue<number>
  drift: MotionValue<number>
  animate: boolean
}) {
  const ref = useRef<HTMLDivElement>(null)
  // Phones: each tile assembles as it reaches the screen, since they are stacked.
  const { scrollYProgress: own } = useScroll({ target: ref, offset: ['start end', 'start 62%'] })
  const ownSmooth = useSpring(own, { stiffness: 120, damping: 24, mass: 0.4 })
  const progress = sharedProgress ?? ownSmooth
  const from = sharedProgress ? scatter[index] : mobileScatter(index)

  const x = useTransform(progress, [0, 1], [from.x, '0%'])
  const y = useTransform(progress, [0, 1], [from.y, '0%'])
  const rotate = useTransform(progress, [0, 1], [from.rotate, 0])
  const scale = useTransform(progress, [0, 1], [from.scale, 1])
  const opacity = useTransform(progress, [0, 0.4], [0, 1])
  // Rounded "window" that opens up as the tile settles.
  const clipPath = useTransform(progress, [0, 0.85], ['inset(10% 8% 10% 8% round 24px)', 'inset(0% 0% 0% 0% round 4px)'])
  const frameOpacity = useTransform(progress, [0.75, 1], [0, 1])
  const frameScale = useTransform(progress, [0.75, 1], [0.94, 1])
  const imageY = useTransform(drift, [0, 1], ['-7%', '7%'])

  const motionStyle = animate ? { x, y, rotate, scale, opacity, clipPath } : undefined

  return (
    <motion.div
      ref={ref}
      style={motionStyle}
      className={cn(
        'group relative isolate flex overflow-hidden rounded-card bg-navy-ink will-change-transform',
        large ? 'min-h-120 lg:min-h-0' : 'min-h-84 lg:min-h-0',
        className,
      )}
    >
      <motion.div style={animate ? { y: imageY } : undefined} className="absolute -inset-y-[8%] inset-x-0 -z-20">
        <Image
          src={promo.image.src}
          alt={promo.image.alt}
          fill
          sizes={large ? '(min-width: 1024px) 55vw, 100vw' : compact ? '(min-width: 1024px) 25vw, 100vw' : '(min-width: 1024px) 45vw, 100vw'}
          className="object-cover transition-transform duration-[2s] ease-luxe group-hover:scale-[1.07]"
        />
      </motion.div>
      <div aria-hidden className="absolute inset-0 -z-10 bg-linear-to-t from-navy-ink/95 via-navy-ink/45 to-navy-ink/5 transition-opacity duration-700 group-hover:opacity-90" />

      {/* Inset gold frame draws in once the tile has landed. */}
      <motion.span
        aria-hidden
        style={animate ? { opacity: frameOpacity, scale: frameScale } : undefined}
        className="pointer-events-none absolute inset-4 border border-gold-light/30 transition-[border-color,inset] duration-700 ease-luxe group-hover:inset-5 group-hover:border-gold-light/70 md:inset-5 md:group-hover:inset-6"
      />
      <span aria-hidden className="pointer-events-none absolute right-8 top-7 font-display text-2xl italic text-gold-light/50 md:right-10 md:top-9">
        {String(index + 1).padStart(2, '0')}
      </span>

      <div className={cn('mt-auto flex flex-col text-white', compact ? 'p-8' : 'p-9 md:p-12', large ? 'max-w-lg' : 'max-w-sm')}>
        <p className="text-eyebrow font-medium uppercase tracking-[0.32em] text-gold-light">{promo.eyebrow}</p>
        <h3 className={cn('mt-4 font-display font-light leading-[1.02]', large ? 'text-5xl md:text-6xl' : compact ? 'text-3xl' : 'text-4xl')}>
          {promo.title} <em className="text-gold-light">{promo.italic}</em>
        </h3>
        {/* Body copy eases open on hover for large screens; always visible elsewhere. */}
        {!compact && (
          <p className="mt-4 text-sm font-light leading-relaxed text-white/75 lg:max-h-0 lg:overflow-hidden lg:opacity-0 lg:transition-all lg:duration-700 lg:ease-luxe lg:group-hover:max-h-24 lg:group-hover:opacity-100 lg:group-focus-within:max-h-24 lg:group-focus-within:opacity-100">
            {promo.text}
          </p>
        )}
        <Link
          href={promo.href}
          className="mt-6 inline-flex min-h-11 w-fit items-center gap-3 border-b border-gold-light/60 pb-1.5 text-label font-medium uppercase tracking-[0.24em] text-white transition-colors after:absolute after:inset-0 hover:text-gold-light"
        >
          {promo.cta}
          <ArrowRight aria-hidden className="size-3.5 transition-transform duration-500 group-hover:translate-x-1.5" />
        </Link>
      </div>
    </motion.div>
  )
}
