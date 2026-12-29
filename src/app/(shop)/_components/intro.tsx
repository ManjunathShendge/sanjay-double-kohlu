'use client'

import { motion } from 'framer-motion'
import { ArrowUpRight } from 'lucide-react'
import Link from 'next/link'
import { Fragment } from 'react'

import { Container, Section } from '@/components/ui/container'
import { Reveal, RevealGroup, RevealItem, luxeEase } from '@/components/ui/reveal'

const HEADING = ['Kachi', 'ghani', 'mustard', 'oil,', 'cold-pressed', 'oils', '&', 'desi', 'ghee,']

const facts = [
  { value: '2×', label: 'The double kohlu' },
  { value: '0', label: 'Refining, bleaching or deodorising' },
  { value: '1–15 L', label: 'Bottles and tins' },
]

/**
 * Plain-language introduction near the top of the page: who we are, what we make and
 * where, in words search engines and shoppers can both read.
 */
export function Intro({ categories }: { categories: Array<{ name: string; href: string }> }) {
  return (
    <Section aria-labelledby="intro-title">
      <Container className="grid items-start gap-12 lg:grid-cols-[1.05fr_1fr] lg:gap-20">
        <div>
          <Reveal>
            <p className="flex items-center gap-3 text-eyebrow font-medium uppercase tracking-[0.3em] text-gold-ink">
              <span aria-hidden className="h-px w-10 bg-gold" />
              From our kohlu in Delhi
            </p>
          </Reveal>
          <h2 id="intro-title" className="mt-6 font-display text-[2.6rem] font-light leading-[1.05] text-navy sm:text-5xl lg:text-[3.6rem]">
            {/* Words rise in one after another, then the gold line underlines the promise. */}
            {/* A real space follows each word so search engines and screen readers read separate words. */}
            {HEADING.map((word, i) => (
              <Fragment key={i}>
                <motion.span
                  className="inline-block"
                  initial={{ opacity: 0, y: '0.6em' }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: '0px 0px -80px 0px' }}
                  transition={{ duration: 0.8, ease: luxeEase, delay: i * 0.05 }}
                >
                  {word}
                </motion.span>{' '}
              </Fragment>
            ))}
            <motion.em
              className="relative inline-block italic text-gold-ink"
              initial={{ opacity: 0, y: '0.6em' }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '0px 0px -80px 0px' }}
              transition={{ duration: 0.8, ease: luxeEase, delay: HEADING.length * 0.05 }}
            >
              pressed the old way.
              <svg aria-hidden viewBox="0 0 300 14" preserveAspectRatio="none" className="absolute -bottom-2 left-0 h-3 w-full overflow-visible">
                <motion.path
                  d="M2 9 C 60 3, 120 3, 170 7 S 260 12, 298 5"
                  fill="none"
                  stroke="var(--color-gold)"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  initial={{ pathLength: 0 }}
                  whileInView={{ pathLength: 1 }}
                  viewport={{ once: true }}
                  transition={{ duration: 1.2, ease: luxeEase, delay: 0.8 }}
                />
              </svg>
            </motion.em>
          </h2>

          <RevealGroup as="ul" className="mt-12 grid grid-cols-3 gap-4 border-t border-line pt-8">
            {facts.map((fact) => (
              <RevealItem as="li" key={fact.label}>
                <p className="font-display text-4xl font-light text-navy md:text-5xl">{fact.value}</p>
                <p className="mt-2 text-xs leading-snug text-muted">{fact.label}</p>
              </RevealItem>
            ))}
          </RevealGroup>
        </div>

        <div className="lg:pt-14">
          <Reveal delay={0.15}>
            <div className="space-y-5 text-base font-light leading-relaxed text-ink/80 md:text-[1.0625rem]">
              <p>
                <strong className="font-medium text-navy">Sanjay Kohlu Wale India Private Limited</strong> makes kachi ghani mustard oil, cold-pressed
                oils and pure desi ghee the traditional way. Mustard and groundnut seeds are bought from growers each season,
                crushed slowly in our double kohlu and bottled without being refined, bleached or deodorised, so the oil keeps the
                natural colour, sharp pungency and aroma that Indian cooking depends on.
              </p>
              <p>
                Use it for an everyday tadka, for deep frying, for achaar that lasts the season, or for a slow, warm oil massage.
                Every batch is checked for purity and taste before it is sealed in 1 L bottles
                to 15 L tins at our home in Shahdara, Delhi.
              </p>
            </div>
          </Reveal>

          {categories.length > 0 && (
            <Reveal delay={0.3}>
              <p className="mt-10 text-eyebrow font-medium uppercase tracking-[0.24em] text-muted">Explore the range</p>
              <ul className="mt-4 flex flex-wrap gap-2.5">
                {categories.map((category) => (
                  <li key={category.href}>
                    <Link
                      href={category.href}
                      className="group inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-4 py-2 text-sm text-navy transition-all duration-500 ease-luxe hover:-translate-y-0.5 hover:border-gold hover:bg-gold-soft hover:shadow-card"
                    >
                      {category.name}
                      <ArrowUpRight aria-hidden className="size-3.5 text-gold-ink transition-transform duration-500 ease-luxe group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                    </Link>
                  </li>
                ))}
              </ul>
            </Reveal>
          )}
        </div>
      </Container>
    </Section>
  )
}
