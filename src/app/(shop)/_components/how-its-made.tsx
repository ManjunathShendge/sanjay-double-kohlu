'use client'

import { motion, useMotionValueEvent, useReducedMotion, useScroll, useSpring, useTransform } from 'framer-motion'
import { Cog, PackageCheck, Sprout, Sun } from 'lucide-react'
import Image from 'next/image'
import { useRef, useState, useSyncExternalStore } from 'react'

import { Container, Section } from '@/components/ui/container'
import { luxeEase } from '@/components/ui/reveal'
import { SectionHeading } from '@/components/ui/section-heading'
import { cn } from '@/lib/utils/format'

import { photos } from '../_data/home'

// Pins from tablet width up. The photos shrink with the screen height so the row fits under the header.
const WIDE = '(min-width: 48rem)'
const subscribeWide = (onChange: () => void) => {
  const query = window.matchMedia(WIDE)
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}
const isWide = () => window.matchMedia(WIDE).matches

// Each step restates a promise the store already makes; keep new steps to facts.
const steps = [
  {
    icon: Sprout,
    title: 'Seeds from farmers',
    text: 'Bold, clean mustard and groundnut seeds are bought from growers each season and pressed while fresh.',
    image: photos.seeds,
  },
  {
    icon: Cog,
    title: 'Crushed slowly in the kohlu',
    text: 'The seeds turn slowly in our double kohlu. Pressing them the kachi ghani way keeps the oil’s natural pungency.',
    image: photos.press,
  },
  {
    icon: Sun,
    title: 'Nothing stripped out',
    text: 'The oil is never refined, bleached or deodorised, so its golden colour, sharp taste and aroma stay as nature made them.',
    image: photos.pour,
  },
  {
    icon: PackageCheck,
    title: 'Checked, then sealed',
    text: 'Every batch is checked for purity and taste before it is sealed and sent across India.',
    image: photos.bottles,
  },
]

/**
 * The making of the oil as four steps. From tablet width up the section pins
 * under the header while you scroll: the gold line draws across, and each step's icon
 * and card come in as the line reaches them. On phones the steps are simply shown.
 */
export function HowItsMade() {
  const ref = useRef<HTMLDivElement>(null)
  const reduce = useReducedMotion() ?? false
  const animated = useSyncExternalStore(subscribeWide, isWide, () => false) && !reduce
  // While pinned, scroll runs from the section reaching the header to its end.
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 80px', 'end end'] })
  // The line fills over the middle of the pin, leaving a beat at each end.
  const lineProgress = useTransform(scrollYProgress, [0.06, 0.82], [0, 1])
  const progress = useSpring(lineProgress, { stiffness: 120, damping: 30, mass: 0.4 })
  const [reached, setReached] = useState(0)

  // The markers sit at 0, ⅓, ⅔ and the end of the line; a step lights up as the line reaches it.
  useMotionValueEvent(scrollYProgress, 'change', (value) => {
    const line = lineProgress.get()
    setReached(value < 0.03 ? 0 : Math.min(steps.length, 1 + Math.floor(line * (steps.length - 1) + 0.001)))
  })

  return (
    <Section aria-labelledby="process-title">
      {/* The tall wrapper sets how long the pin lasts; its sticky child stays in view meanwhile. */}
      <div ref={ref} className={cn(animated && 'h-[300vh]')}>
        <div className={cn(animated && 'sticky top-20 flex h-[calc(100svh-5rem)] flex-col justify-center')}>
          <Container>
            <SectionHeading id="process-title" eyebrow="How it’s made" title="From Seed to Bottle," italic="the Kachi Ghani Way" align="center" />

            <ol className="relative grid gap-12 md:grid-cols-4 md:gap-8">
              {/* The track and its gold fill: vertical on phones, across the markers from md up. */}
              <span aria-hidden className="absolute bottom-6 left-6 top-6 w-px bg-line md:inset-x-[12.5%] md:bottom-auto md:top-6 md:h-px md:w-auto" />
              <span aria-hidden className="absolute bottom-6 left-6 top-6 w-px bg-gold md:hidden" />
              <motion.span
                aria-hidden
                style={{ scaleX: animated ? progress : 1 }}
                className="absolute inset-x-[12.5%] top-6 hidden h-px origin-left bg-gold md:block"
              />

              {steps.map((step, i) => {
                // Before the line reaches a step, it is hidden and unlit from md up only.
                const active = !animated || i < reached
                const Icon = step.icon
                return (
                  <li key={step.title} className="relative grid grid-cols-[3rem_minmax(0,1fr)] gap-5 md:flex md:flex-col md:items-center md:text-center">
                    <motion.span
                      animate={animated && active ? { scale: [0.85, 1.12, 1] } : { scale: 1 }}
                      transition={{ duration: 0.6, ease: luxeEase }}
                      className={cn(
                        'relative z-10 grid size-12 place-items-center rounded-full border border-gold bg-navy text-gold-light shadow-[0_0_0_6px_var(--color-ivory),0_10px_24px_-10px_rgb(19_32_90/0.6)] transition-colors duration-700',
                        !active && 'md:border-line md:bg-surface md:text-navy/50 md:shadow-[0_0_0_6px_var(--color-ivory)]',
                      )}
                    >
                      <Icon aria-hidden className="size-5" />
                    </motion.span>

                    <div
                      className={cn(
                        'transition-[opacity,translate,filter] duration-900 ease-luxe md:mt-6 md:w-full',
                        !active && 'md:translate-y-8 md:opacity-0 md:blur-[6px]',
                      )}
                    >
                      <p className="font-display text-lg italic text-gold-ink">Step {i + 1}</p>
                      <h3 className="mt-1 font-display text-2xl leading-snug text-navy">{step.title}</h3>
                      <p className="mt-2 font-light leading-relaxed text-muted md:mx-auto md:max-w-60">{step.text}</p>
                      <div className="group relative mt-5 aspect-4/3 w-full overflow-hidden rounded-card bg-parchment md:mx-auto md:aspect-auto md:h-[clamp(6rem,20svh,12rem)] md:max-w-64">
                        <Image
                          src={step.image.src}
                          alt={step.image.alt}
                          fill
                          sizes="(min-width: 768px) 22vw, 80vw"
                          className="object-cover transition-transform duration-[1.4s] ease-luxe group-hover:scale-[1.07]"
                        />
                        <span aria-hidden className="pointer-events-none absolute inset-2 rounded-[2px] border border-gold-light/40" />
                      </div>
                    </div>
                  </li>
                )
              })}
            </ol>
          </Container>
        </div>
      </div>
    </Section>
  )
}
