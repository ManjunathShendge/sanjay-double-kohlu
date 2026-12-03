'use client'

import { animate, motion, useInView, useMotionValue, useMotionValueEvent, useReducedMotion, useScroll, useTransform, type MotionValue } from 'framer-motion'
import { Lock } from 'lucide-react'
import Image from 'next/image'
import { useEffect, useRef, useState } from 'react'

import { Container, Section } from '@/components/ui/container'
import { Reveal } from '@/components/ui/reveal'
import { SectionHeading } from '@/components/ui/section-heading'
import { cn } from '@/lib/utils/format'

import { photos } from '../_data/home'

const pillars = [
  {
    title: 'Pressed in a Traditional Kohlu',
    text: 'Seeds are crushed slowly in our double kohlu, never refined, bleached or deodorised. The oil keeps the natural colour, pungency and aroma your cooking depends on.',
    image: photos.press,
  },
  {
    title: 'Quality-Checked, Every Batch',
    text: 'Each batch is checked for purity and taste before it is sealed, so every bottle tastes the way it should.',
    image: photos.pour,
  },
  {
    title: 'Seeds Sourced from Farmers',
    text: 'Bold, clean mustard and groundnut seeds, bought from growers each season and pressed while fresh.',
    image: photos.field,
  },
  {
    title: 'Pan-India Delivery, Secure Checkout',
    text: 'From 1 L bottles to 15 L tins, delivered to your door. Payments are encrypted and handled by Razorpay.',
    image: photos.bottles,
  },
]

const number = (i: number) => String(i + 1).padStart(2, '0')

/**
 * "Why Us": the four promises as cards that stack as you scroll. A framed photo
 * stays pinned beside them and wipes to the active promise's image, with a caption
 * and progress rail. On phones each card carries its own photo.
 */
export function WhyUs() {
  const listRef = useRef<HTMLOListElement>(null)
  const reduceMotion = useReducedMotion() ?? false
  const [active, setActive] = useState(0)
  // Drives how far buried cards shrink. 0 as the first card settles, 1 as the last one does.
  const { scrollYProgress } = useScroll({ target: listRef, offset: ['start 35%', 'end 85%'] })
  // The active promise is the last card that has (nearly) landed on the stack.
  const { scrollY } = useScroll()
  useMotionValueEvent(scrollY, 'change', () => {
    const cards = listRef.current?.querySelectorAll<HTMLElement>(':scope > li')
    if (!cards) return
    let next = 0
    cards.forEach((card, i) => {
      const pinnedTop = parseFloat(getComputedStyle(card).top) || 0
      if (card.getBoundingClientRect().top <= pinnedTop + window.innerHeight * 0.12) next = i
    })
    setActive(next)
  })

  return (
    <Section aria-labelledby="why-title">
      <Container className="grid gap-12 lg:grid-cols-[1fr_1.1fr] lg:gap-20">
        <div className="hidden lg:block">
          <div className="sticky top-36">
            <div className="relative aspect-4/5 overflow-hidden rounded-card bg-navy-ink shadow-lift">
              {pillars.map((pillar, i) => (
                <Image
                  key={pillar.title}
                  src={pillar.image.src}
                  alt={i === active ? pillar.image.alt : ''}
                  fill
                  sizes="(min-width: 1360px) 560px, 45vw"
                  // The active photo wipes up over the previous one.
                  style={{ zIndex: i === active ? 2 : 1 }}
                  className={cn(
                    'object-cover transition-[clip-path,transform] duration-1000 ease-luxe motion-reduce:transition-none',
                    i === active ? 'scale-100 [clip-path:inset(0_0_0_0)]' : 'scale-110 [clip-path:inset(100%_0_0_0)]',
                  )}
                />
              ))}
              <span aria-hidden className="absolute inset-0 z-10 bg-linear-to-t from-navy-ink/75 via-transparent to-navy-ink/10" />
              <span aria-hidden className="pointer-events-none absolute inset-5 z-10 border border-gold-light/40" />

              {/* Progress rail: one segment per promise. */}
              <ol aria-hidden className="absolute right-9 top-1/2 z-10 flex -translate-y-1/2 flex-col gap-2 drop-shadow-[0_1px_2px_rgb(7_13_38/0.6)]">
                {pillars.map((pillar, i) => (
                  <li key={pillar.title} className={cn('w-0.5 rounded-full transition-all duration-700 ease-luxe', i === active ? 'h-12 bg-gold-light' : i < active ? 'h-6 bg-gold-light/70' : 'h-6 bg-white/50')} />
                ))}
              </ol>

              <div aria-live="polite" className="absolute inset-x-10 bottom-10 z-10 text-white">
                <motion.div key={active} initial={reduceMotion ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}>
                  <p className="font-display text-xl italic text-gold-light">{number(active)} <span className="text-white/50">/ {number(pillars.length - 1)}</span></p>
                  <p className="mt-2 max-w-xs font-display text-3xl font-light leading-tight">{pillars[active].title}</p>
                </motion.div>
              </div>
            </div>

            {/* Floating seal over the photo's corner. */}
            <div className="absolute -bottom-10 -right-10 z-20 grid size-44 place-items-center rounded-full bg-navy text-center text-white shadow-lift ring-1 ring-gold/40 ring-offset-4 ring-offset-ivory">
              <div>
                <Counter to={100} suffix="%" className="block font-display text-5xl font-light text-gold-light" />
                <span className="mt-1 block text-micro uppercase leading-relaxed tracking-[0.24em] text-white/80">
                  Unrefined
                  <br />
                  Kohlu Pressed
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:pt-10">
          <SectionHeading id="why-title" eyebrow="Why Double Kohlu" title="Pressed Slowly," italic="Packed Honestly" />
          <ol ref={listRef} className="relative">
            {pillars.map((pillar, i) => (
              <PillarCard
                key={pillar.title}
                pillar={pillar}
                index={i}
                total={pillars.length}
                isActive={i === active}
                progress={scrollYProgress}
                animate={!reduceMotion}
              />
            ))}
          </ol>
          <Reveal className="mt-12">
            <p className="mb-3 flex items-center gap-2 text-eyebrow font-medium uppercase tracking-[0.24em] text-muted">
              <Lock aria-hidden className="size-3.5" />
              Secure payments
            </p>
            <ul aria-label="Accepted payment methods" className="flex flex-wrap gap-2">
              {['UPI', 'Visa', 'Mastercard', 'Razorpay'].map((method) => (
                <li key={method} className="border border-line px-3.5 py-1.5 text-eyebrow font-medium uppercase tracking-[0.16em] text-navy">
                  {method}
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </Container>
    </Section>
  )
}

function PillarCard({
  pillar, index, total, isActive, progress, animate,
}: {
  pillar: (typeof pillars)[number]
  index: number
  total: number
  isActive: boolean
  progress: MotionValue<number>
  animate: boolean
}) {
  const isLast = index === total - 1
  // Once later cards land on top, this one recedes: slightly smaller and dimmer.
  const settledAt = (index + 1) / total
  const scale = useTransform(progress, [settledAt, 1], [1, 1 - (total - 1 - index) * 0.045])
  const shade = useTransform(progress, [settledAt, 1], [0, (total - 1 - index) * 0.06])

  return (
    <li
      // Each card pins a little lower than the one before, so their tops fan into a stack.
      style={{ top: `calc(9rem + ${index * 1.4}rem)` }}
      className={cn('sticky', isLast ? 'pb-0' : 'pb-[28vh] lg:pb-[34vh]')}
    >
      <motion.article
        style={animate ? { scale } : undefined}
        className={cn(
          'relative origin-top overflow-hidden rounded-card border bg-surface p-7 shadow-card transition-[border-color,box-shadow] duration-700 md:p-10',
          isActive ? 'border-gold/60 shadow-lift' : 'border-line',
        )}
      >
        {/* Gold rule across the top of the active card. */}
        <span aria-hidden className={cn('absolute inset-x-0 top-0 h-0.5 origin-left bg-linear-to-r from-gold via-gold-light to-gold transition-transform duration-700 ease-luxe', isActive ? 'scale-x-100' : 'scale-x-0')} />

        <div className="relative mb-6 aspect-video overflow-hidden rounded-card lg:hidden">
          <Image src={pillar.image.src} alt={pillar.image.alt} fill sizes="(min-width: 640px) 80vw, 90vw" className="object-cover" />
          <span aria-hidden className="absolute inset-3 border border-gold-light/40" />
        </div>

        <div className="grid grid-cols-[3.5rem_minmax(0,1fr)] gap-4 md:grid-cols-[5rem_minmax(0,1fr)]">
          <span className={cn('font-display text-4xl font-light italic transition-colors duration-700 md:text-5xl', isActive ? 'text-gold' : 'text-gold/50')}>
            {number(index)}
          </span>
          <div>
            <h3 className="font-display text-2xl leading-snug text-navy md:text-[1.75rem]">{pillar.title}</h3>
            <p className="mt-3 max-w-md font-light leading-relaxed text-muted">{pillar.text}</p>
          </div>
        </div>

        {/* Darkens cards buried under the stack so the top card reads first. */}
        <motion.span aria-hidden style={animate ? { opacity: shade } : { opacity: 0 }} className="pointer-events-none absolute inset-0 bg-navy-ink" />
      </motion.article>
    </li>
  )
}

/** Counts up from zero the first time it scrolls into view. */
function Counter({ to, suffix = '', className }: { to: number; suffix?: string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true })
  const reduce = useReducedMotion()
  const value = useMotionValue(reduce ? to : 0)
  const text = useTransform(value, (v) => `${Math.round(v)}${suffix}`)

  useEffect(() => {
    if (!inView || reduce) return
    const controls = animate(value, to, { duration: 2, ease: [0.22, 1, 0.36, 1] })
    return () => controls.stop()
  }, [inView, reduce, to, value])

  return (
    <motion.span ref={ref} className={className}>
      {text}
    </motion.span>
  )
}
