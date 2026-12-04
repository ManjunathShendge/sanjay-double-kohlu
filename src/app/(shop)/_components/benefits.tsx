'use client'

import { AnimatePresence, motion } from 'framer-motion'
import { ArrowRight } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { useState } from 'react'

import { Container, Section } from '@/components/ui/container'
import { Reveal, luxeEase } from '@/components/ui/reveal'
import { SectionHeading } from '@/components/ui/section-heading'
import { cn } from '@/lib/utils/format'

import { photos } from '../_data/home'

// Culinary and traditional uses only: food-advertising rules restrict health claims.
const benefits = [
  { title: 'Natural pungency', lead: 'For an everyday tadka', text: 'Kachi ghani oil carries the sharp aroma of mustard into every tadka, so a little goes a long way.', image: photos.tadka, slug: 'everyday-cooking', cta: 'Shop everyday cooking' },
  { title: 'Made for the kadai', lead: 'For deep frying', text: 'A high smoke point and a clean finish for pakoras, puris and fish, fried the way your kitchen always has.', image: photos.frying, slug: 'deep-frying', cta: 'Shop oils for frying' },
  { title: 'The base of a good achaar', lead: 'For pickles', text: 'Its pungency suits pickles made to keep through the season, the traditional way.', image: photos.pickles, slug: 'pickles-achaar', cta: 'Shop oils for achaar' },
  { title: 'A warm oil massage', lead: 'For hair & body', text: 'Warmed slightly, mustard oil is a traditional choice for a slow hair and body massage.', image: photos.care, slug: 'hair-body-care', cta: 'Shop hair & body care' },
  { title: 'A clear, steady flame', lead: 'For puja & diya', text: 'A pure oil for the diya, for every prayer and festival evening.', image: photos.diya, slug: 'puja-diya', cta: 'Shop puja & diya' },
]

/** Uses of kachi ghani oil as a hover/tap explorer, with the photo cross-fading alongside. */
export function Benefits({ collectionSlugs }: { collectionSlugs: string[] }) {
  const [active, setActive] = useState(0)
  const current = benefits[active]

  return (
    <Section aria-labelledby="benefits-title">
      <Container>
        <SectionHeading id="benefits-title" eyebrow="Benefits & uses" title="One Oil," italic="So Many Kitchens" />
        <div className="grid items-stretch gap-10 lg:grid-cols-[1fr_1.1fr] lg:gap-16">
          <Reveal>
            <ul className="flex flex-col">
              {benefits.map((benefit, i) => {
                const selected = i === active
                const href = collectionSlugs.includes(benefit.slug) ? `/collections/${benefit.slug}` : null
                return (
                  <li key={benefit.title} className="relative border-b border-line last:border-b-0">
                    {selected && (
                      <motion.span layoutId="benefit-marker" aria-hidden className="absolute inset-y-3 -left-4 w-0.5 rounded-full bg-gold md:-left-6" transition={{ type: 'spring', stiffness: 380, damping: 32 }} />
                    )}
                    <button
                      type="button"
                      onMouseEnter={() => setActive(i)}
                      onFocus={() => setActive(i)}
                      onClick={() => setActive(i)}
                      aria-expanded={selected}
                      className="group flex w-full items-baseline gap-5 py-5 text-left"
                    >
                      <span className={cn('font-display text-lg italic transition-colors duration-500', selected ? 'text-gold-ink' : 'text-muted/60')}>0{i + 1}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-micro font-medium uppercase tracking-[0.22em] text-muted">{benefit.lead}</span>
                        <span className={cn('mt-1 block font-display text-2xl transition-[color,transform] duration-500 ease-luxe md:text-3xl', selected ? 'translate-x-1 text-navy' : 'text-navy/55 group-hover:text-navy/80')}>
                          {benefit.title}
                        </span>
                      </span>
                    </button>
                    <AnimatePresence initial={false}>
                      {selected && (
                        <motion.div
                          key="detail"
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.5, ease: luxeEase }}
                          className="overflow-hidden"
                        >
                          <div className="pb-6 pl-11 pr-2">
                            <p className="max-w-md font-light leading-relaxed text-muted">{benefit.text}</p>
                            {href && (
                              <Link href={href} className="group/link mt-4 inline-flex items-center gap-2 text-label font-medium uppercase tracking-[0.2em] text-navy">
                                <span className="border-b border-gold/60 pb-0.5 transition-colors group-hover/link:border-navy">{benefit.cta}</span>
                                <ArrowRight aria-hidden className="size-3.5 transition-transform duration-500 ease-luxe group-hover/link:translate-x-1" />
                              </Link>
                            )}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </li>
                )
              })}
            </ul>
          </Reveal>

          <Reveal delay={0.15} className="relative hidden min-h-120 overflow-hidden rounded-card bg-navy-ink shadow-lift lg:block">
            <AnimatePresence initial={false}>
              <motion.div
                key={current.title}
                className="absolute inset-0"
                initial={{ opacity: 0, scale: 1.08 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 1.1, ease: luxeEase }}
              >
                <Image src={current.image.src} alt={current.image.alt} fill sizes="(min-width: 1024px) 45vw, 0px" className="object-cover" />
              </motion.div>
            </AnimatePresence>
            <span aria-hidden className="absolute inset-0 bg-linear-to-t from-navy-ink/80 via-navy-ink/10 to-transparent" />
            <span aria-hidden className="pointer-events-none absolute inset-5 border border-gold-light/40" />
            <div className="absolute inset-x-10 bottom-10 text-white">
              <AnimatePresence mode="wait" initial={false}>
                <motion.p
                  key={current.title}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.5, ease: luxeEase }}
                  className="font-display text-4xl font-light leading-tight"
                >
                  {current.title}
                  <span className="mt-1 block text-xl italic text-gold-light">{current.lead}</span>
                </motion.p>
              </AnimatePresence>
            </div>
          </Reveal>
        </div>
      </Container>
    </Section>
  )
}
