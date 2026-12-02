'use client'

import { motion, useInView, useMotionValue, useReducedMotion, useTransform, animate } from 'framer-motion'
import { Lock } from 'lucide-react'
import { useEffect, useRef } from 'react'

import { Container, Section } from '@/components/ui/container'
import { LuxeImage } from '@/components/ui/luxe-image'
import { RevealGroup, RevealItem, Reveal } from '@/components/ui/reveal'
import { SectionHeading } from '@/components/ui/section-heading'

import { photos } from '../_data/home'

const pillars = [
  {
    title: 'Pressed in a Traditional Kohlu',
    text: 'Seeds are crushed slowly in our double kohlu, never refined, bleached or deodorised. The oil keeps the natural colour, pungency and aroma your cooking depends on.',
  },
  {
    title: 'Quality-Checked, Every Batch',
    text: 'Each batch is checked for purity and taste before it is sealed.',
  },
  {
    title: 'Seeds Sourced from Farmers',
    text: 'Bold, clean mustard and groundnut seeds, bought from growers each season.',
  },
  {
    title: 'Pan-India Delivery, Secure Checkout',
    text: 'From 1 L bottles to 15 L tins, delivered to your door with encrypted payments.',
  },
]

/** "Why Us" as an editorial split: a tall photograph beside four numbered pillars. */
export function WhyUs() {
  return (
    <Section aria-labelledby="why-title">
      <Container className="grid gap-12 lg:grid-cols-[1fr_1.1fr] lg:gap-20">
        <div>
          {/* The photo and its seal stay in view while the pillars scroll past. */}
          <div className="relative lg:sticky lg:top-36">
            <LuxeImage
              src={photos.pour.src}
              alt={photos.pour.alt}
              sizes="(min-width: 1024px) 45vw, 100vw"
              parallax
              className="aspect-4/5 rounded-card"
            >
              <span aria-hidden className="pointer-events-none absolute inset-5 border border-gold-light/40" />
            </LuxeImage>
            {/* Floating seal over the photo's corner. */}
            <Reveal delay={0.4} className="absolute -bottom-10 right-6 md:-right-10">
              <div className="grid size-40 place-items-center rounded-full bg-navy text-center text-white shadow-lift ring-1 ring-gold/40 ring-offset-4 ring-offset-ivory md:size-44">
                <div>
                  <Counter to={100} suffix="%" className="block font-display text-5xl font-light text-gold-light" />
                  <span className="mt-1 block text-[0.6rem] uppercase leading-relaxed tracking-[0.24em] text-white/80">
                    Unrefined
                    <br />
                    Kohlu Pressed
                  </span>
                </div>
              </div>
            </Reveal>
          </div>
        </div>

        <div className="pt-6 lg:pt-10">
          <SectionHeading id="why-title" eyebrow="Why Double Kohlu" title="Pressed Slowly," italic="Packed Honestly" />
          <RevealGroup as="ul" className="border-t border-line">
            {pillars.map((p, i) => (
              <RevealItem as="li" key={p.title} className="group grid grid-cols-[3.5rem_1fr] gap-4 border-b border-line py-8 md:grid-cols-[5rem_1fr]">
                <span className="font-display text-4xl font-light italic text-gold transition-colors duration-500 group-hover:text-crimson md:text-5xl">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <div>
                  <h3 className="font-display text-2xl text-navy md:text-[1.75rem]">{p.title}</h3>
                  <p className="mt-2 max-w-md font-light leading-relaxed text-muted">{p.text}</p>
                </div>
              </RevealItem>
            ))}
          </RevealGroup>
          <Reveal className="mt-8">
            <p className="mb-3 flex items-center gap-2 text-[0.65rem] font-medium uppercase tracking-[0.24em] text-muted">
              <Lock aria-hidden className="size-3.5" />
              Secure payments
            </p>
            <ul aria-label="Accepted payment methods" className="flex flex-wrap gap-2">
              {['UPI', 'Visa', 'Mastercard', 'Razorpay'].map((method) => (
                <li key={method} className="border border-line px-3.5 py-1.5 text-[0.68rem] font-medium uppercase tracking-[0.16em] text-navy">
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
