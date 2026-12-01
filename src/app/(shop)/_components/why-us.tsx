'use client'

import { motion } from 'framer-motion'
import { Cog, FlaskConical, Truck, Wheat, Lock } from 'lucide-react'

import { Container, Section } from '@/components/ui/container'
import { MustardFields, Honeycomb } from '@/components/ui/patterns'
import { ProductArt } from '@/components/ui/product-art'
import { RevealGroup, RevealItem } from '@/components/ui/reveal'
import { SectionHeading } from '@/components/ui/section-heading'
import { cn } from '@/lib/utils/format'

/**
 * "Why Us" as an asymmetric bento grid. Each card has a soft amber
 * glow that follows the pointer, set through CSS variables so it never re-renders.
 */
export function WhyUs() {
  return (
    <Section aria-labelledby="why-title">
      <Container>
        <SectionHeading id="why-title" eyebrow="Why Double Kohlu" title="Pressed Slowly, Packed Honestly" />

        <RevealGroup className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 lg:grid-rows-[auto_auto] lg:gap-5">
          {/* Large feature card */}
          <BentoCard tone="forest" gridClassName="md:col-span-2 lg:row-span-2" className="lg:min-h-120">
            <Honeycomb tone="white" className="opacity-50 mask-[linear-gradient(to_top_left,black,transparent_65%)]" />
            <div className="relative z-10 max-w-sm">
              <IconBadge tone="forest">
                <Cog aria-hidden strokeWidth={1.6} className="size-5" />
              </IconBadge>
              <h3 className="mt-6 font-display text-3xl font-medium leading-tight text-white md:text-4xl">
                Pressed in a Traditional Kohlu
              </h3>
              <p className="mt-4 leading-relaxed text-white/75">
                Seeds are crushed slowly in our double kohlu, never refined, bleached or deodorised. The oil keeps the
                natural colour, pungency and aroma your cooking depends on.
              </p>
            </div>
            <motion.div
              aria-hidden
              className="pointer-events-none absolute -bottom-8 -right-6 w-[58%] max-w-68 md:w-[44%]"
              whileHover={{ rotate: -3 }}
            >
              <ProductArt art={{ kind: 'bottle', fill: '#C98B1E', label: 'Mustard' }} title="" />
            </motion.div>
          </BentoCard>

          <BentoCard tone="honey">
            <IconBadge tone="honey">
              <FlaskConical aria-hidden strokeWidth={1.6} className="size-5" />
            </IconBadge>
            <p className="mt-6 font-display text-[2.6rem] font-medium leading-none text-forest">Every batch</p>
            <h3 className="mt-3 font-semibold text-charcoal">Quality-Checked</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-charcoal/75">
              Each batch is checked for purity and taste before it is sealed.
            </p>
          </BentoCard>

          <BentoCard tone="surface" className="pb-0 md:pb-0">
            <IconBadge tone="surface">
              <Wheat aria-hidden strokeWidth={1.6} className="size-5" />
            </IconBadge>
            <h3 className="mt-6 font-semibold text-charcoal">Seeds Sourced from Farmers</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-muted">
              Bold, clean mustard and groundnut seeds, bought from growers each season.
            </p>
            <div className="-mx-7 mt-6 h-24 overflow-hidden md:-mx-8">
              <MustardFields title="" className="translate-y-[-38%] scale-110" />
            </div>
          </BentoCard>

          <BentoCard tone="surface" gridClassName="lg:col-span-2">
            <div className="flex h-full flex-col justify-between gap-6 sm:flex-row sm:items-end">
              <div className="max-w-xs">
                <IconBadge tone="surface">
                  <Truck aria-hidden strokeWidth={1.6} className="size-5" />
                </IconBadge>
                <h3 className="mt-6 font-semibold text-charcoal">Pan-India Delivery, Secure Checkout</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">
                  From 1 L bottles to 15 L tins, delivered to your door with encrypted payments.
                </p>
              </div>
              <div className="sm:text-right">
                <p className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-muted sm:justify-end">
                  <Lock aria-hidden className="size-3.5" />
                  Secure payments
                </p>
                <ul aria-label="Accepted payment methods" className="flex flex-wrap gap-2 sm:justify-end">
                  {['UPI', 'Visa', 'Mastercard', 'Razorpay'].map((method) => (
                    <li
                      key={method}
                      className="rounded-lg border border-line bg-cream px-3 py-1.5 text-xs font-bold tracking-wide text-forest"
                    >
                      {method}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </BentoCard>
        </RevealGroup>
      </Container>
    </Section>
  )
}

const cardTones = {
  forest: 'bg-forest',
  honey: 'bg-honey-soft',
  surface: 'bg-surface shadow-card',
} as const

function BentoCard({
  tone,
  gridClassName,
  className,
  children,
}: {
  tone: keyof typeof cardTones
  /** Grid placement, such as column and row spans. */
  gridClassName?: string
  /** Styles for the card surface itself. */
  className?: string
  children: React.ReactNode
}) {
  function trackPointer(e: React.PointerEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect()
    e.currentTarget.style.setProperty('--x', `${e.clientX - rect.left}px`)
    e.currentTarget.style.setProperty('--y', `${e.clientY - rect.top}px`)
  }

  return (
    <RevealItem className={cn('group h-full', gridClassName)}>
      <div
        onPointerMove={trackPointer}
        className={cn(
          'relative flex h-full flex-col overflow-hidden rounded-card p-7 transition-[transform,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-lift md:p-8',
          cardTones[tone],
          className,
        )}
      >
        {/* Pointer-following glow. */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          style={{
            background: `radial-gradient(360px circle at var(--x, 50%) var(--y, 50%), ${
              tone === 'forest' ? 'rgb(232 163 23 / 0.18)' : 'rgb(232 163 23 / 0.14)'
            }, transparent 65%)`,
          }}
        />
        <div className="relative flex h-full flex-col">{children}</div>
      </div>
    </RevealItem>
  )
}

function IconBadge({ tone, children }: { tone: keyof typeof cardTones; children: React.ReactNode }) {
  return (
    <span
      className={cn(
        'grid size-12 place-items-center rounded-2xl transition-transform duration-500 group-hover:-rotate-6 group-hover:scale-105',
        tone === 'forest' && 'bg-honey text-charcoal',
        tone === 'honey' && 'bg-honey text-charcoal',
        tone === 'surface' && 'bg-forest-soft text-forest',
      )}
    >
      {children}
    </span>
  )
}
