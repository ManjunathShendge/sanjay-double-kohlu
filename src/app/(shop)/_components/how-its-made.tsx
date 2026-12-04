'use client'

import { motion, useMotionValueEvent, useScroll, useSpring } from 'framer-motion'
import { Cog, PackageCheck, Sprout, Sun } from 'lucide-react'
import Image from 'next/image'
import { useRef, useState } from 'react'

import { Container, Section } from '@/components/ui/container'
import { Reveal, luxeEase } from '@/components/ui/reveal'
import { SectionHeading } from '@/components/ui/section-heading'
import { cn } from '@/lib/utils/format'

import { photos } from '../_data/home'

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

/** The making of the oil as four steps, with a gold line that fills as you scroll. */
export function HowItsMade() {
  const ref = useRef<HTMLOListElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 80%', 'end 55%'] })
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 30, mass: 0.4 })
  const [reached, setReached] = useState(0)

  // A step lights up once the line reaches its marker.
  useMotionValueEvent(scrollYProgress, 'change', (value) => {
    setReached(Math.min(steps.length, Math.floor(value * steps.length + 0.35)))
  })

  return (
    <Section aria-labelledby="process-title">
      <Container>
        <SectionHeading id="process-title" eyebrow="How it’s made" title="From Seed to Bottle," italic="the Kachi Ghani Way" align="center" />

        <ol ref={ref} className="relative grid gap-12 md:grid-cols-4 md:gap-8">
          {/* The track and its gold fill: vertical on phones, across the markers from md up. */}
          <span aria-hidden className="absolute bottom-6 left-6 top-6 w-px bg-line md:inset-x-[12.5%] md:bottom-auto md:top-6 md:h-px md:w-auto" />
          <motion.span
            aria-hidden
            style={{ scaleY: progress }}
            className="absolute bottom-6 left-6 top-6 w-px origin-top bg-gold md:hidden"
          />
          <motion.span
            aria-hidden
            style={{ scaleX: progress }}
            className="absolute inset-x-[12.5%] top-6 hidden h-px origin-left bg-gold md:block"
          />

          {steps.map((step, i) => {
            const active = i < reached
            const Icon = step.icon
            return (
              <li key={step.title} className="relative grid grid-cols-[3rem_minmax(0,1fr)] gap-5 md:flex md:flex-col md:items-center md:text-center">
                <motion.span
                  animate={active ? { scale: [0.85, 1.12, 1] } : { scale: 1 }}
                  transition={{ duration: 0.6, ease: luxeEase }}
                  className={cn(
                    'relative z-10 grid size-12 place-items-center rounded-full border transition-colors duration-700',
                    active ? 'border-gold bg-navy text-gold-light shadow-[0_0_0_6px_var(--color-ivory),0_10px_24px_-10px_rgb(19_32_90/0.6)]' : 'border-line bg-surface text-navy/50 shadow-[0_0_0_6px_var(--color-ivory)]',
                  )}
                >
                  <Icon aria-hidden className="size-5" />
                </motion.span>

                <Reveal delay={i * 0.08} className="md:mt-6 md:w-full">
                  <p className="font-display text-lg italic text-gold-ink">Step {i + 1}</p>
                  <h3 className="mt-1 font-display text-2xl leading-snug text-navy">{step.title}</h3>
                  <p className="mt-2 font-light leading-relaxed text-muted md:mx-auto md:max-w-60">{step.text}</p>
                  <div className="group relative mt-5 aspect-4/3 w-full overflow-hidden rounded-card bg-parchment md:mx-auto md:max-w-64">
                    <Image
                      src={step.image.src}
                      alt={step.image.alt}
                      fill
                      sizes="(min-width: 768px) 22vw, 80vw"
                      className={cn('object-cover transition-[transform,filter] duration-[1.4s] ease-luxe group-hover:scale-[1.07]', !active && 'grayscale-[60%]')}
                    />
                    <span aria-hidden className="pointer-events-none absolute inset-2 rounded-[2px] border border-gold-light/40" />
                  </div>
                </Reveal>
              </li>
            )
          })}
        </ol>
      </Container>
    </Section>
  )
}
