import { ArrowRight } from 'lucide-react'
import Link from 'next/link'

import { Container, Section } from '@/components/ui/container'
import { Honeycomb } from '@/components/ui/patterns'
import { ProductArt, type ArtSpec } from '@/components/ui/product-art'
import { RevealGroup, RevealItem } from '@/components/ui/reveal'
import { cn } from '@/lib/utils/format'

interface Promo {
  eyebrow: string
  title: string
  text: string
  cta: string
  href: string
  theme: 'cream' | 'forest' | 'amber'
  art: ArtSpec[]
  artLabel: string
  className: string
}

const promos: Promo[] = [
  {
    eyebrow: 'Our Signature',
    title: 'Kachi Ghani Mustard Oil from ₹249',
    text: 'Pressed slowly in a kohlu so the oil keeps its natural pungency, colour and aroma. The heart of every tadka.',
    cta: 'Shop Mustard Oil',
    href: '/collections/mustard-oil',
    theme: 'cream',
    art: [
      { kind: 'bottle', fill: '#C98B1E', label: 'Mustard' },
      { kind: 'tin', fill: '#C98B1E', label: '5 L' },
    ],
    artLabel: 'Bottle and tin of kachi ghani mustard oil',
    className: 'lg:row-span-2 min-h-[22rem] lg:min-h-[34rem]',
  },
  {
    eyebrow: 'Pure Desi Ghee',
    title: 'Slow-Cooked, Small Batches',
    text: 'Golden, grainy ghee with the aroma of home-made.',
    cta: 'Shop Desi Ghee',
    href: '/collections/desi-ghee',
    theme: 'forest',
    art: [{ kind: 'ghee', fill: '#F2D88C', label: 'Desi Ghee' }],
    artLabel: 'Jar of pure desi ghee',
    className: 'min-h-[16rem]',
  },
  {
    eyebrow: 'Bulk 15 L Tins',
    title: 'For Kitchens & Shops',
    text: 'Better prices on 5 L and 15 L tins for restaurants, caterers and retailers.',
    cta: 'Shop Bulk Tins',
    href: '/collections/bulk',
    theme: 'amber',
    art: [{ kind: 'tin', fill: '#C98B1E', accent: '#D7DADF', label: '15 L' }],
    artLabel: '15 litre tin of mustard oil',
    className: 'min-h-[16rem]',
  },
]

const themes = {
  cream: { card: 'bg-honey-wash border border-line', eyebrow: 'text-honey-ink', title: 'text-forest', text: 'text-muted', cta: 'bg-forest text-white hover:bg-forest-deep' },
  forest: { card: 'bg-forest', eyebrow: 'text-honey', title: 'text-white', text: 'text-white/80', cta: 'bg-honey text-charcoal hover:bg-[#d4930f]' },
  amber: { card: 'bg-honey', eyebrow: 'text-forest', title: 'text-charcoal', text: 'text-charcoal/80', cta: 'bg-forest text-white hover:bg-forest-deep' },
} as const

export function PromoBento() {
  return (
    <Section aria-label="Featured offers">
      <Container>
        <RevealGroup className="grid gap-5 lg:grid-cols-[1.35fr_1fr] lg:grid-rows-2">
          {promos.map((promo) => {
            const t = themes[promo.theme]
            const large = promo.theme === 'cream'
            return (
              <RevealItem key={promo.title} className={cn('group relative overflow-hidden rounded-card', t.card, promo.className)}>
                {promo.theme !== 'amber' ? (
                  <Honeycomb tone={promo.theme === 'forest' ? 'white' : 'amber'} className="opacity-50 mask-[linear-gradient(to_left,black,transparent_70%)]" />
                ) : null}

                <div className={cn('relative z-10 flex h-full flex-col p-7 md:p-9', large ? 'max-w-sm pb-28 sm:pb-0' : 'max-w-[70%] sm:max-w-[62%]')}>
                  <p className={cn('text-xs font-semibold uppercase tracking-[0.16em]', t.eyebrow)}>{promo.eyebrow}</p>
                  <h3 className={cn('mt-3 font-display font-medium leading-tight', large ? 'text-4xl md:text-5xl' : 'text-2xl md:text-3xl', t.title)}>
                    {promo.title}
                  </h3>
                  <p className={cn('mt-3 text-sm leading-relaxed', t.text)}>{promo.text}</p>
                  <Link
                    href={promo.href}
                    className={cn('mt-auto inline-flex w-fit items-center gap-2 whitespace-nowrap rounded-btn px-5 py-2.5 text-sm font-semibold transition-colors', t.cta)}
                  >
                    {promo.cta}
                    <ArrowRight aria-hidden className="size-4 transition-transform group-hover:translate-x-1" />
                  </Link>
                </div>

                {/* Product art bleeds off the bottom-right edge. */}
                <div
                  role="img"
                  aria-label={promo.artLabel}
                  className={cn(
                    'pointer-events-none absolute transition-transform duration-700 ease-out group-hover:-translate-y-2 group-hover:-rotate-2',
                    large ? '-bottom-10 -right-8 flex w-[78%] max-w-[26rem] md:-bottom-14' : '-bottom-12 -right-12 w-[46%] max-w-[15rem] sm:-right-10 sm:w-[52%]',
                  )}
                >
                  {promo.art.map((art, i) => (
                    <div key={i} className={cn(promo.art.length > 1 && (i === 0 ? 'w-[58%] translate-x-[18%]' : 'mt-[18%] w-[52%]'), promo.art.length === 1 && 'w-full')}>
                      <ProductArt art={art} title="" />
                    </div>
                  ))}
                </div>
              </RevealItem>
            )
          })}
        </RevealGroup>
      </Container>
    </Section>
  )
}
