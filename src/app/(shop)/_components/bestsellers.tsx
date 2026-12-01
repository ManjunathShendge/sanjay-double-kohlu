'use client'

import { AnimatePresence, motion } from 'framer-motion'
import { useState } from 'react'

import { Container, Section } from '@/components/ui/container'
import { Reveal } from '@/components/ui/reveal'
import { SectionHeading } from '@/components/ui/section-heading'
import { ProductCard } from '@/features/catalog/components/product-card'
import type { ProductSummary } from '@/features/catalog/types'
import { cn } from '@/lib/utils/format'

import type { bestsellerTabs } from '../_data/home'

type TabValue = (typeof bestsellerTabs)[number]['value']

/** Two rows of five on desktop. */
const MAX_PRODUCTS = 10

export function Bestsellers({
  products,
  tabs,
}: {
  products: ProductSummary[]
  tabs: typeof bestsellerTabs
}) {
  const [active, setActive] = useState<TabValue>('all')
  const visible = (active === 'all' ? products : products.filter((p) => p.category === active)).slice(0, MAX_PRODUCTS)

  return (
    <Section aria-labelledby="bestsellers-title">
      <Container>
        <SectionHeading
          id="bestsellers-title"
          eyebrow="Bestsellers"
          title="Loved by Thousands"
          viewAllHref="/collections/bestsellers"
          className="mb-6 md:mb-8"
        />

        <Reveal delay={0.05}>
          <div role="group" aria-label="Filter bestsellers" className="no-scrollbar -mx-6 mb-8 flex gap-2 overflow-x-auto px-6">
            {tabs.map((tab) => {
              const selected = tab.value === active
              return (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => setActive(tab.value)}
                  aria-pressed={selected}
                  className={cn(
                    'relative shrink-0 rounded-full px-5 py-2 text-sm font-semibold transition-colors duration-200',
                    selected ? 'text-white' : 'bg-surface text-charcoal shadow-card hover:text-forest',
                  )}
                >
                  {selected ? (
                    <motion.span
                      layoutId="bestseller-tab"
                      className="absolute inset-0 rounded-full bg-forest"
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    />
                  ) : null}
                  <span className="relative">{tab.label}</span>
                </button>
              )
            })}
          </div>
        </Reveal>

        <motion.ul layout className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-5" aria-live="polite">
          <AnimatePresence mode="popLayout" initial={false}>
            {visible.map((product, i) => (
              <motion.li
                key={product.id}
                layout
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '0px 0px -60px 0px' }}
                exit={{ opacity: 0, scale: 0.94, transition: { duration: 0.2 } }}
                transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1], delay: (i % 5) * 0.06 }}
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
