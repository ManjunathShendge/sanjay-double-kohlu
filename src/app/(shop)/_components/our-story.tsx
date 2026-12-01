'use client'

import { motion, useScroll, useTransform } from 'framer-motion'
import { ArrowRight, Check } from 'lucide-react'
import Link from 'next/link'
import { useRef } from 'react'

import { Container, Section } from '@/components/ui/container'
import { MustardFields } from '@/components/ui/patterns'
import { Reveal, RevealGroup, RevealItem } from '@/components/ui/reveal'

const points = [
  'Seeds are crushed slowly in a traditional kohlu, the way oil has been pressed for generations.',
  'Nothing is refined, bleached or deodorised, so the oil keeps its natural colour and aroma.',
  'Every batch is checked for quality before it is sealed and shipped.',
]

export function OurStory() {
  const ref = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] })
  const imageY = useTransform(scrollYProgress, [0, 1], ['-8%', '8%'])

  return (
    <Section aria-labelledby="story-title" band className="bg-honey-wash">
      <Container className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
        <Reveal>
          {/* Replace with kohlu or mustard-field photography when supplied. */}
          <div ref={ref} className="relative aspect-[5/4] overflow-hidden rounded-card shadow-lift">
            <motion.div style={{ y: imageY }} className="absolute -inset-y-[10%] inset-x-0">
              <MustardFields title="Mustard fields in full yellow bloom" />
            </motion.div>
          </div>
        </Reveal>

        <div>
          <Reveal>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-honey-ink">Our Story</p>
            <h2 id="story-title" className="mt-3 font-display text-3xl font-medium leading-tight text-forest md:text-[2.75rem]">
              Pressed the Way It Should Be
            </h2>
          </Reveal>
          <RevealGroup as="ul" className="mt-7 space-y-4">
            {points.map((point) => (
              <RevealItem as="li" key={point} className="flex gap-3">
                <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-forest">
                  <Check aria-hidden className="size-3.5 text-white" strokeWidth={3} />
                </span>
                <span className="leading-relaxed text-charcoal">{point}</span>
              </RevealItem>
            ))}
          </RevealGroup>
          <Reveal delay={0.2}>
            <Link
              href="/pages/our-story"
              className="group mt-8 inline-flex items-center gap-2 font-semibold text-forest underline decoration-honey decoration-2 underline-offset-[6px]"
            >
              Read Our Story
              <ArrowRight aria-hidden className="size-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </Reveal>
        </div>
      </Container>
    </Section>
  )
}
