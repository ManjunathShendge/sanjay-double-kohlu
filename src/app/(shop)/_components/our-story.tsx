'use client'

import { motion, useScroll, useTransform } from 'framer-motion'
import { ArrowRight } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { useRef } from 'react'

import { Container } from '@/components/ui/container'
import { LuxeImage } from '@/components/ui/luxe-image'
import { Ornament } from '@/components/ui/ornament'
import { Reveal, RevealGroup, RevealItem } from '@/components/ui/reveal'

import { photos } from '../_data/home'

const points = [
  'Seeds are crushed slowly in a traditional kohlu, the way oil has been pressed for generations.',
  'Nothing is refined, bleached or deodorised, so the oil keeps its natural colour and aroma.',
  'Every batch is checked for quality before it is sealed and shipped.',
]

/**
 * A full-bleed mustard-field photograph that drifts with the scroll, with the
 * story set beside an inset close-up of seeds.
 */
export function OurStory() {
  const ref = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] })
  const bgY = useTransform(scrollYProgress, [0, 1], ['-12%', '12%'])
  const insetY = useTransform(scrollYProgress, [0, 1], ['18%', '-18%'])

  return (
    <section ref={ref} aria-labelledby="story-title" className="grain relative isolate my-10 overflow-hidden bg-navy-ink py-24 text-white md:my-17.5 md:py-40">
      <motion.div aria-hidden style={{ y: bgY }} className="absolute inset-y-[-14%] inset-x-0 -z-20">
        <Image src={photos.field.src} alt="" fill sizes="100vw" className="object-cover" />
      </motion.div>
      <div aria-hidden className="absolute inset-0 -z-10 bg-linear-to-r from-navy-ink/95 via-navy-ink/80 to-navy-ink/30" />

      <Container className="grid items-center gap-14 lg:grid-cols-[1.1fr_0.9fr] lg:gap-20">
        <div>
          <Reveal>
            <p className="flex items-center gap-3 text-[0.7rem] font-medium uppercase tracking-[0.32em] text-gold-light">
              <span aria-hidden className="h-px w-10 bg-current" />
              Our Story
            </p>
            <h2 id="story-title" className="mt-5 font-display text-5xl font-light leading-[1.02] md:text-7xl">
              Pressed the Way <em className="text-foil">It Should Be</em>
            </h2>
            <Ornament tone="light" className="mt-8" />
          </Reveal>
          <RevealGroup as="ul" className="mt-10 max-w-xl space-y-6">
            {points.map((point, i) => (
              <RevealItem as="li" key={point} className="flex gap-5">
                <span className="font-display text-xl italic text-gold-light">{['i', 'ii', 'iii'][i]}.</span>
                <span className="font-light leading-relaxed text-white/80">{point}</span>
              </RevealItem>
            ))}
          </RevealGroup>
          <Reveal delay={0.2}>
            <Link
              href="/pages/our-story"
              className="group mt-12 inline-flex items-center gap-3 border-b border-gold-light/60 pb-1.5 text-[0.72rem] font-medium uppercase tracking-[0.24em] transition-colors hover:text-gold-light"
            >
              Read Our Story
              <ArrowRight aria-hidden className="size-3.5 transition-transform duration-500 group-hover:translate-x-1.5" />
            </Link>
          </Reveal>
        </div>

        <motion.div style={{ y: insetY }} className="relative mx-auto w-full max-w-md">
          <LuxeImage
            src={photos.seeds.src}
            alt={photos.seeds.alt}
            sizes="(min-width: 1024px) 30vw, 90vw"
            className="aspect-3/4 rounded-t-full"
          >
            <span aria-hidden className="pointer-events-none absolute inset-3 rounded-t-full border border-gold-light/50" />
          </LuxeImage>
          <Reveal delay={0.5} className="absolute -left-6 bottom-10 bg-ivory px-7 py-5 text-navy shadow-lift md:-left-12">
            <p className="font-display text-4xl font-light text-gold-ink">2×</p>
            <p className="mt-1 text-[0.62rem] font-medium uppercase tracking-[0.24em] text-muted">The double kohlu</p>
          </Reveal>
        </motion.div>
      </Container>
    </section>
  )
}
