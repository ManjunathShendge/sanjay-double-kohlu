'use client'

import { AnimatePresence, motion } from 'framer-motion'
import { ArrowRight, Mail, Phone, Plus } from 'lucide-react'
import Link from 'next/link'
import { useId, useState } from 'react'

import { Container, Section } from '@/components/ui/container'
import { Reveal, RevealGroup, RevealItem, luxeEase } from '@/components/ui/reveal'
import { homeFaqs } from '@/features/content/home-faqs'
import { cn } from '@/lib/utils/format'

/** Common questions as an accordion, beside a way to ask your own. */
export function HomeFaq({ phone, email }: { phone: string | null; email: string | null }) {
  const [open, setOpen] = useState<number | null>(0)
  const baseId = useId()

  return (
    <Section aria-labelledby="faq-title">
      <Container className="grid items-start gap-12 lg:grid-cols-[0.85fr_1.15fr] lg:gap-20">
        <Reveal className="lg:sticky lg:top-40">
          <p className="flex items-center gap-3 text-eyebrow font-medium uppercase tracking-[0.3em] text-gold-ink">
            <span aria-hidden className="h-px w-10 bg-gold" /> Questions, answered
          </p>
          <h2 id="faq-title" className="mt-5 font-display text-5xl font-light leading-[1.05] text-navy md:text-6xl">
            Good to <em className="text-gold-ink">know.</em>
          </h2>
          <p className="mt-5 max-w-sm font-light leading-relaxed text-muted">
            About kachi ghani oil, how it’s made, and ordering from us.
          </p>

          <div className="relative mt-10 overflow-hidden rounded-xl bg-navy p-7 text-white shadow-lift">
            <span aria-hidden className="pointer-events-none absolute -right-10 -top-12 size-36 rounded-full bg-gold/25 blur-2xl" />
            <p className="relative font-display text-2xl">Still have a question?</p>
            <p className="relative mt-1.5 text-sm text-white/70">We’re happy to help with orders, packs and wholesale.</p>
            <div className="relative mt-5 flex flex-col gap-2.5 text-sm">
              {phone && (
                <a href={`tel:${phone.replace(/[^\d+]/g, '')}`} className="group inline-flex items-center gap-3 text-white/90 transition-colors hover:text-gold-light">
                  <span className="grid size-8 place-items-center rounded-full bg-white/10 transition-colors group-hover:bg-gold group-hover:text-navy-ink"><Phone aria-hidden className="size-3.5" /></span>
                  {phone}
                </a>
              )}
              {email && (
                <a href={`mailto:${email}`} className="group inline-flex min-w-0 items-center gap-3 text-white/90 transition-colors hover:text-gold-light">
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-white/10 transition-colors group-hover:bg-gold group-hover:text-navy-ink"><Mail aria-hidden className="size-3.5" /></span>
                  <span className="truncate">{email}</span>
                </a>
              )}
            </div>
            <Link href="/pages/contact" className="group relative mt-6 inline-flex items-center gap-2 text-label font-medium uppercase tracking-[0.2em] text-gold-light">
              <span className="border-b border-gold-light/50 pb-0.5">Send us a message</span>
              <ArrowRight aria-hidden className="size-3.5 transition-transform duration-500 ease-luxe group-hover:translate-x-1" />
            </Link>
          </div>
        </Reveal>

        <RevealGroup as="ul" className="divide-y divide-line border-y border-line">
          {homeFaqs.map((faq, i) => {
            const expanded = open === i
            const panelId = `${baseId}-panel-${i}`
            const buttonId = `${baseId}-button-${i}`
            return (
              <RevealItem as="li" key={faq.question} className="relative">
                {expanded && (
                  <motion.span layoutId={`${baseId}-bar`} aria-hidden className="absolute -left-4 inset-y-4 w-0.5 rounded-full bg-gold md:-left-6" transition={{ type: 'spring', stiffness: 380, damping: 34 }} />
                )}
                <h3>
                  <button
                    id={buttonId}
                    type="button"
                    aria-expanded={expanded}
                    aria-controls={panelId}
                    onClick={() => setOpen(expanded ? null : i)}
                    className="group flex w-full items-center justify-between gap-6 py-6 text-left"
                  >
                    <span className={cn('font-display text-xl leading-snug transition-colors duration-500 md:text-2xl', expanded ? 'text-navy' : 'text-navy/75 group-hover:text-navy')}>
                      {faq.question}
                    </span>
                    <span
                      className={cn(
                        'grid size-9 shrink-0 place-items-center rounded-full border transition-[background-color,border-color,color,transform] duration-500 ease-luxe',
                        expanded ? 'rotate-45 border-navy bg-navy text-gold-light' : 'border-line text-navy group-hover:border-gold group-hover:bg-gold-soft',
                      )}
                    >
                      <Plus aria-hidden className="size-4" />
                    </span>
                  </button>
                </h3>
                <AnimatePresence initial={false}>
                  {expanded && (
                    <motion.div
                      id={panelId}
                      role="region"
                      aria-labelledby={buttonId}
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.5, ease: luxeEase }}
                      className="overflow-hidden"
                    >
                      <p className="max-w-2xl pb-7 pr-12 font-light leading-relaxed text-muted">{faq.answer}</p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </RevealItem>
            )
          })}
        </RevealGroup>
      </Container>
    </Section>
  )
}
