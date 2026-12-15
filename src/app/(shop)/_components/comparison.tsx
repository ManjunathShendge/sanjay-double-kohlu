'use client'

import { motion } from 'framer-motion'
import { Check, Minus } from 'lucide-react'

import { Container, Section } from '@/components/ui/container'
import { luxeEase } from '@/components/ui/reveal'
import { SectionHeading } from '@/components/ui/section-heading'

const rows = [
  { aspect: 'How it’s made', ours: 'Seeds crushed slowly in a kohlu', refined: 'Usually extracted with high heat and chemical solvents' },
  { aspect: 'After pressing', ours: 'Bottled as pressed: never refined, bleached or deodorised', refined: 'Refined, bleached and deodorised' },
  { aspect: 'Colour', ours: 'Natural, deep golden', refined: 'Pale and uniform' },
  { aspect: 'Taste & aroma', ours: 'Sharp pungency and full aroma kept', refined: 'Neutral; the flavour is taken out' },
  { aspect: 'Best for', ours: 'Tadka, deep frying, achaar and traditional cooking', refined: 'Dishes that need a neutral oil' },
]

const row = {
  hidden: { opacity: 0, y: 18 },
  visible: (i: number) => ({ opacity: 1, y: 0, transition: { duration: 0.7, ease: luxeEase, delay: 0.15 + i * 0.09 } }),
}

/** Kachi ghani against refined oil, row by row. Built as an accessible table. */
export function Comparison() {
  return (
    <Section aria-labelledby="compare-title" band className="bg-yellow-soft">
      <Container>
        <SectionHeading id="compare-title" eyebrow="Know your oil" title="Kachi Ghani" italic="vs Refined Oil" align="center" />

        <motion.div
          role="table"
          aria-labelledby="compare-title"
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '0px 0px -100px 0px' }}
          className="relative mx-auto max-w-5xl"
        >
          {/* The highlighted column behind "Our kachi ghani" on wider screens. */}
          <motion.span
            aria-hidden
            variants={{ hidden: { opacity: 0, scaleY: 0.92 }, visible: { opacity: 1, scaleY: 1, transition: { duration: 0.9, ease: luxeEase } } }}
            className="absolute inset-y-0 left-[28%] hidden w-[36%] origin-top rounded-xl bg-navy shadow-lift ring-1 ring-yellow/60 md:block"
          />

          <div role="row" className="relative hidden grid-cols-[28%_36%_36%] md:grid">
            <span role="columnheader"><span className="sr-only">Aspect</span></span>
            <span role="columnheader" className="flex items-center justify-center gap-2 px-6 pb-5 pt-7 text-center">
              <span className="rounded-full bg-yellow px-3 py-1 text-micro font-semibold uppercase tracking-[0.2em] text-navy-ink">Ours</span>
              <span className="font-display text-2xl text-white">Kachi ghani</span>
            </span>
            <span role="columnheader" className="flex items-center justify-center px-6 pb-5 pt-7 text-center font-display text-2xl text-navy/60">Refined oil</span>
          </div>

          {rows.map((r, i) => (
            <motion.div
              key={r.aspect}
              role="row"
              custom={i}
              variants={row}
              className="relative grid grid-cols-2 gap-x-3 gap-y-3 border-b border-line py-5 last:border-b-0 md:grid-cols-[28%_36%_36%] md:gap-0 md:border-b-0 md:py-0"
            >
              <span role="rowheader" className="col-span-2 font-display text-xl text-navy md:col-span-1 md:flex md:items-center md:border-t md:border-line md:py-6 md:pr-6 md:text-2xl">
                {r.aspect}
              </span>
              <span role="cell" className="flex items-start gap-3 rounded-lg bg-navy p-4 text-sm leading-relaxed text-white md:rounded-none md:border-t md:border-white/10 md:bg-transparent md:px-7 md:py-6 md:text-[0.9375rem]">
                <motion.span
                  variants={{ hidden: { scale: 0, rotate: -40 }, visible: { scale: 1, rotate: 0, transition: { type: 'spring', stiffness: 420, damping: 16, delay: 0.35 + i * 0.09 } } }}
                  className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-yellow text-navy-ink"
                >
                  <Check aria-hidden className="size-3.5" strokeWidth={3} />
                </motion.span>
                <span><span className="mb-1 block text-micro font-semibold uppercase tracking-[0.18em] text-yellow md:sr-only">Kachi ghani</span>{r.ours}</span>
              </span>
              <span role="cell" className="flex items-start gap-3 rounded-lg border border-line bg-surface p-4 text-sm leading-relaxed text-muted md:rounded-none md:border-0 md:border-t md:bg-transparent md:px-7 md:py-6 md:text-[0.9375rem]">
                <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-line/70 text-muted">
                  <Minus aria-hidden className="size-3.5" strokeWidth={3} />
                </span>
                <span><span className="mb-1 block text-micro font-semibold uppercase tracking-[0.18em] text-muted md:sr-only">Refined oil</span>{r.refined}</span>
              </span>
            </motion.div>
          ))}
          <div aria-hidden className="h-6" />
        </motion.div>
      </Container>
    </Section>
  )
}
