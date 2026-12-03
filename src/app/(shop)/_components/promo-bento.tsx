import { ArrowRight } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'

import { Container, Section } from '@/components/ui/container'
import { RevealGroup, RevealItem } from '@/components/ui/reveal'
import { cn } from '@/lib/utils/format'

import { photos } from '../_data/home'

interface Promo {
  eyebrow: string
  title: string
  italic: string
  text: string
  cta: string
  href: string
  image: { src: string; alt: string }
  className: string
}

const promos: Promo[] = [
  {
    eyebrow: 'Our Signature',
    title: 'Kachi Ghani Mustard Oil,',
    italic: 'from ₹249',
    text: 'Pressed slowly in a kohlu so the oil keeps its natural pungency, colour and aroma. The heart of every tadka.',
    cta: 'Shop Mustard Oil',
    href: '/collections/mustard-oil',
    image: photos.bubbles,
    className: 'lg:row-span-2 min-h-120 lg:min-h-176',
  },
  {
    eyebrow: 'Pure Desi Ghee',
    title: 'Slow-Cooked,',
    italic: 'Small Batches',
    text: 'Golden, grainy ghee with the aroma of home-made.',
    cta: 'Shop Desi Ghee',
    href: '/collections/desi-ghee',
    image: photos.ghee,
    className: 'min-h-84',
  },
  {
    eyebrow: 'Bulk 15 L Tins',
    title: 'For Kitchens',
    italic: '& Shops',
    text: 'Better prices on 5 L and 15 L tins for restaurants, caterers and retailers.',
    cta: 'Shop Bulk Tins',
    href: '/collections/bulk',
    image: photos.press,
    className: 'min-h-84',
  },
]

export function PromoBento({ collectionSlugs = [] }: { collectionSlugs?: string[] }) {
  const availablePromos = promos.filter(promo => collectionSlugs.includes(promo.href.split('/').pop() ?? ''))
  if (!availablePromos.length) return null
  return (
    <Section aria-label="Featured collections">
      <Container>
        <RevealGroup className="grid gap-5 lg:grid-cols-[1.25fr_1fr] lg:grid-rows-2 lg:gap-6">
          {availablePromos.map((promo, i) => {
            const large = i === 0
            return (
              <RevealItem
                key={promo.href}
                className={cn('group relative isolate flex overflow-hidden rounded-card bg-navy-ink', promo.className)}
              >
                <Image
                  src={promo.image.src}
                  alt={promo.image.alt}
                  fill
                  sizes={large ? '(min-width: 1024px) 55vw, 100vw' : '(min-width: 1024px) 45vw, 100vw'}
                  className="-z-20 object-cover transition-transform duration-[2s] ease-luxe group-hover:scale-[1.07]"
                />
                <div
                  aria-hidden
                  className="absolute inset-0 -z-10 bg-linear-to-t from-navy-ink/95 via-navy-ink/45 to-navy-ink/5 transition-opacity duration-700 group-hover:opacity-90"
                />
                {/* Inset gold frame. */}
                <span
                  aria-hidden
                  className="pointer-events-none absolute inset-4 border border-gold-light/25 transition-[border-color,inset] duration-700 ease-luxe group-hover:inset-5 group-hover:border-gold-light/60 md:inset-5 md:group-hover:inset-6"
                />

                <div className={cn('mt-auto flex flex-col p-9 text-white md:p-12', large ? 'max-w-lg' : 'max-w-sm')}>
                  <p className="text-[0.68rem] font-medium uppercase tracking-[0.32em] text-gold-light">{promo.eyebrow}</p>
                  <h3 className={cn('mt-4 font-display font-light leading-[1.02]', large ? 'text-5xl md:text-6xl' : 'text-4xl')}>
                    {promo.title} <em className="text-gold-light">{promo.italic}</em>
                  </h3>
                  {/* Body copy eases open on hover for large screens; always visible elsewhere. */}
                  <p className="mt-4 text-sm font-light leading-relaxed text-white/75 lg:max-h-0 lg:overflow-hidden lg:opacity-0 lg:transition-all lg:duration-700 lg:ease-luxe lg:group-hover:max-h-24 lg:group-hover:opacity-100 lg:group-focus-within:max-h-24 lg:group-focus-within:opacity-100">
                    {promo.text}
                  </p>
                  <Link
                    href={promo.href}
                    className="mt-6 inline-flex w-fit items-center gap-3 border-b border-gold-light/60 pb-1.5 text-[0.72rem] font-medium uppercase tracking-[0.24em] text-white transition-colors after:absolute after:inset-0 hover:text-gold-light"
                  >
                    {promo.cta}
                    <ArrowRight aria-hidden className="size-3.5 transition-transform duration-500 group-hover:translate-x-1.5" />
                  </Link>
                </div>
              </RevealItem>
            )
          })}
        </RevealGroup>
      </Container>
    </Section>
  )
}
