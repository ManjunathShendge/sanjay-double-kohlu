'use client'

import { animate, motion, useInView, useMotionValue, useMotionValueEvent, useReducedMotion, useScroll, useTransform } from 'framer-motion'
import { Lock } from 'lucide-react'
import Image from 'next/image'
import { useCallback, useEffect, useRef, useState } from 'react'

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
    title: 'Delivered to Your Door, Secure Checkout',
    text: 'From 1 L bottles to 15 L tins, delivered to your door. Payments are encrypted and handled by Razorpay.',
    image: photos.bottles,
  },
]

const number = (i: number) => String(i + 1).padStart(2, '0')

/** Height of the pinned photo: fits under the header with room to spare, so it is never cut off. */
const FRAME_HEIGHT = 'min(calc(100svh - 12.5rem), 46rem)'

/**
 * "Why Us": the four promises sit in a plain list. As you scroll, the one level
 * with the pinned photo becomes active and the photo wipes to its image, with a
 * caption and progress rail. Phones show each card's photo inline.
 */
export function WhyUs() {
  const frameRef = useRef<HTMLDivElement>(null)
  const listRef = useRef<HTMLOListElement>(null)
  const reduceMotion = useReducedMotion() ?? false
  const [active, setActive] = useState(0)

  const update = useCallback(() => {
    const cards = listRef.current?.querySelectorAll<HTMLElement>(':scope > li')
    const frame = frameRef.current?.getBoundingClientRect()
    if (!cards || !frame?.height) return
    // The active promise is the last card whose top has passed the photo's middle.
    const line = frame.top + frame.height / 2
    let next = 0
    cards.forEach((card, i) => {
      if (card.getBoundingClientRect().top <= line) next = i
    })
    setActive(next)
  }, [])

  const { scrollY } = useScroll()
  useMotionValueEvent(scrollY, 'change', update)
  useEffect(() => {
    update()
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [update])

  return (
    <Section aria-labelledby="why-title">
      <Container className="grid gap-12 lg:grid-cols-[1fr_1.1fr] lg:gap-20">
        <div className="hidden lg:block">
          <div className="sticky top-38">
            <div ref={frameRef} style={{ height: FRAME_HEIGHT }} className="relative overflow-hidden rounded-card bg-navy-ink shadow-lift">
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

              <div aria-live="polite" className="absolute inset-x-10 bottom-10 z-10 pr-28 text-white">
                <motion.div key={active} initial={reduceMotion ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}>
                  <p className="font-display text-xl italic text-gold-light">{number(active)} <span className="text-white/50">/ {number(pillars.length - 1)}</span></p>
                  <p className="mt-2 max-w-xs font-display text-3xl font-light leading-tight">{pillars[active].title}</p>
                </motion.div>
              </div>
            </div>

            {/* Seal tucked into the photo's corner, kept on screen. */}
            <div className="absolute -bottom-6 -right-8 z-20 grid size-40 place-items-center rounded-full bg-navy text-center text-white shadow-lift ring-1 ring-gold/40 ring-offset-4 ring-offset-ivory">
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

        {/* Bottom room lets the last card reach the photo's middle while the photo is pinned. */}
        <div className="lg:pb-[22svh]">
          <SectionHeading id="why-title" eyebrow="Why Double Kohlu" title="Pressed Slowly," italic="Packed Honestly" />
          <ol ref={listRef} className="grid gap-6 lg:gap-8">
            {pillars.map((pillar, i) => (
              <li key={pillar.title}>
                <PillarCard pillar={pillar} index={i} isActive={i === active} />
              </li>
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

function PillarCard({ pillar, index, isActive }: { pillar: (typeof pillars)[number]; index: number; isActive: boolean }) {
  return (
    <article
      className={cn(
        'relative w-full overflow-hidden rounded-card border bg-surface p-7 shadow-card transition-[border-color,box-shadow,opacity] duration-700 ease-luxe md:p-10',
        // Desktop: the active promise lifts with a gold edge; the others step back.
        isActive ? 'border-line lg:border-gold/60 lg:shadow-lift' : 'border-line lg:opacity-45 lg:shadow-none',
      )}
    >
      {/* Gold rule across the top of the active card. */}
      <span aria-hidden className={cn('absolute inset-x-0 top-0 hidden h-0.5 origin-left bg-linear-to-r from-gold via-gold-light to-gold transition-transform duration-700 ease-luxe lg:block', isActive ? 'scale-x-100' : 'scale-x-0')} />

      <div className="relative mb-6 aspect-video overflow-hidden rounded-card lg:hidden">
        <Image src={pillar.image.src} alt={pillar.image.alt} fill sizes="(min-width: 640px) 80vw, 90vw" className="object-cover" />
        <span aria-hidden className="absolute inset-3 border border-gold-light/40" />
      </div>

      <div className="grid grid-cols-[3.5rem_minmax(0,1fr)] gap-4 md:grid-cols-[5rem_minmax(0,1fr)]">
        <span className="font-display text-4xl font-light italic text-gold md:text-5xl">{number(index)}</span>
        <div>
          <h3 className="font-display text-2xl leading-snug text-navy md:text-[1.75rem]">{pillar.title}</h3>
          <p className="mt-3 max-w-md font-light leading-relaxed text-muted">{pillar.text}</p>
        </div>
      </div>
    </article>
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
