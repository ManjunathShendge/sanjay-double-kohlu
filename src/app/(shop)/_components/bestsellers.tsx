'use client'

import { AnimatePresence, motion } from 'framer-motion'
import { useState } from 'react'

import { Container, Section } from '@/components/ui/container'
import { Reveal, luxeEase } from '@/components/ui/reveal'
import { SectionHeading } from '@/components/ui/section-heading'
import { ProductCard } from '@/features/catalog/components/product-card'
import type { ProductSummary } from '@/features/catalog/types'
import { cn } from '@/lib/utils/format'

type TabValue = string

/** Two rows of four on desktop. */
const MAX_PRODUCTS = 8

export function Bestsellers({
  products,
  tabs,
}: {
  products: ProductSummary[]
  tabs: { label: string; value: string }[]
}) {
  const [active, setActive] = useState<TabValue>('all')
  const visible = (active === 'all' ? products : products.filter((p) => p.category === active)).slice(0, MAX_PRODUCTS)

  return (
    <Section aria-labelledby="bestsellers-title">
      <Container>
        <SectionHeading
          id="bestsellers-title"
          eyebrow="Explore our products"
          title="Discover"
          italic="Our Collection"
          viewAllHref="/collections/all"
          align="center"
          className="mb-8 md:mb-10"
        />

        <Reveal delay={0.05}>
          <div
            role="group"
            aria-label="Filter products"
            className="no-scrollbar -mx-6 mb-12 flex justify-start gap-8 overflow-x-auto border-b border-line px-6 sm:justify-center md:gap-12"
          >
            {tabs.map((tab) => {
              const selected = tab.value === active
              return (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => setActive(tab.value)}
                  aria-pressed={selected}
                  className={cn(
                    'relative shrink-0 pb-4 text-label font-medium uppercase tracking-[0.22em] transition-colors duration-300',
                    selected ? 'text-navy' : 'text-muted hover:text-navy',
                  )}
                >
                  {tab.label}
                  {selected ? (
                    <motion.span
                      layoutId="bestseller-tab"
                      className="absolute inset-x-0 -bottom-px h-0.5 bg-gold"
                      transition={{ type: 'spring', stiffness: 380, damping: 34 }}
                    />
                  ) : null}
                </button>
              )
            })}
          </div>
        </Reveal>

        {products.length === 0 && <p className="py-10 text-center text-muted">Our collection is being prepared. Please check back soon.</p>}
        <motion.ul layout className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-8 lg:gap-y-14" aria-live="polite">
          <AnimatePresence mode="popLayout" initial={false}>
            {visible.map((product, i) => (
              <motion.li
                key={product.id}
                layout
                initial={{ opacity: 0, y: 40 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '0px 0px -60px 0px' }}
                exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.25 } }}
                transition={{ duration: 0.9, ease: luxeEase, delay: (i % 4) * 0.08 }}
              >
                <ProductCard product={product} />
              </motion.li>
            ))}
          </AnimatePresence>
        </motion.ul>
      </Container>
    </Section>
  )
}
