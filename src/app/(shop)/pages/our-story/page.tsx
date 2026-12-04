import type { Metadata } from 'next'
import { ArrowUpRight, BadgeCheck, Droplet, Sprout } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'

import { ButtonLink } from '@/components/ui/button'
import { Container, Section } from '@/components/ui/container'
import { Ornament } from '@/components/ui/ornament'
import { Reveal, RevealGroup, RevealItem } from '@/components/ui/reveal'
import { getStorefrontCatalog } from '@/features/catalog/server/storefront'
import { PageIntro } from '@/features/content/components/page-intro'
import { ScrollFilm } from '@/features/content/components/scroll-film'

export const metadata: Metadata = {
  title: 'Our Story',
  description: 'How Sanjay Double Kohlu Brand presses kachi ghani mustard oil and cold-pressed oils the traditional way, from seed to bottle.',
  alternates: { canonical: '/pages/our-story' },
}

// Promises the store already makes elsewhere; add one only once it is true.
const promises = [
  { icon: Sprout, title: 'Seeds from growers', text: 'Bold, clean mustard and groundnut seeds, bought from farmers each season and pressed while fresh.' },
  { icon: Droplet, title: 'Never refined', text: 'Not refined, bleached or deodorised, so the oil keeps its natural colour, pungency and aroma.' },
  { icon: BadgeCheck, title: 'Checked every batch', text: 'Each batch is checked for purity and taste before it is sealed and sent across India.' },
]

export default async function Page() {
  const { collections } = await getStorefrontCatalog()
  const range = collections.filter((c) => c.showInNavigation)

  return (
    <>
      <PageIntro title="Our Story" eyebrow="Sanjay Double Kohlu Brand" description="A familiar name, a slow press and oil the way it has always been made." />

      <Section aria-labelledby="name-title">
        <Container className="grid items-center gap-12 md:grid-cols-2 md:gap-20">
          <Reveal className="relative mx-auto aspect-4/5 w-full max-w-md overflow-hidden rounded-t-full bg-parchment">
            <Image src="/images/oil-mill.jpg" alt="Golden oil running from the press" fill sizes="(min-width: 768px) 40vw, 90vw" className="object-cover" />
            <span aria-hidden className="absolute inset-4 rounded-t-full border border-gold/60" />
          </Reveal>
          <Reveal delay={0.1}>
            <p className="text-eyebrow font-medium uppercase tracking-[0.28em] text-gold-ink">At the heart of our name</p>
            <h2 id="name-title" className="mt-4 font-display text-4xl leading-tight text-navy md:text-5xl">
              The kohlu. <em className="text-gold-ink">Twice over.</em>
            </h2>
            <p className="mt-6 font-light leading-relaxed text-muted">
              A kohlu is the traditional oil press of North India: a heavy pestle that turns slowly, crushing seeds until the
              oil runs. Our name carries it twice. Every bottle of Sanjay Double Kohlu Brand begins in our double kohlu, pressed the
              kachi ghani way.
            </p>
            <p className="mt-5 font-light leading-relaxed text-muted">
              We make kachi ghani mustard oil, cold-pressed oils and pure desi ghee from our home in Shahdara, Delhi, and we
              keep them the way they come from the press: never refined, bleached or deodorised.
            </p>
            <Ornament className="my-8" />
            <p className="font-display text-xl italic text-navy">Scroll on to watch the press at work.</p>
          </Reveal>
        </Container>
      </Section>

      <ScrollFilm />

      <Section aria-labelledby="promise-title">
        <Container>
          <Reveal className="mx-auto max-w-2xl text-center">
            <p className="text-eyebrow font-medium uppercase tracking-[0.28em] text-gold-ink">What we promise</p>
            <h2 id="promise-title" className="mt-4 font-display text-4xl text-navy md:text-5xl">
              Pressed slowly, <em className="text-gold-ink">packed honestly.</em>
            </h2>
          </Reveal>
          <RevealGroup as="ul" className="mt-14 grid gap-6 md:grid-cols-3">
            {promises.map(({ icon: Icon, title, text }) => (
              <RevealItem as="li" key={title}>
                <div className="group h-full rounded-xl border border-line bg-surface p-8 transition-[transform,box-shadow,border-color] duration-700 ease-luxe hover:-translate-y-1.5 hover:border-gold/50 hover:shadow-lift">
                  <span className="grid size-12 place-items-center rounded-full bg-navy text-gold-light transition-transform duration-700 ease-luxe group-hover:scale-110">
                    <Icon aria-hidden className="size-5" />
                  </span>
                  <h3 className="mt-6 font-display text-2xl text-navy">{title}</h3>
                  <p className="mt-3 font-light leading-relaxed text-muted">{text}</p>
                </div>
              </RevealItem>
            ))}
          </RevealGroup>
        </Container>
      </Section>

      {range.length > 0 && (
        <Section aria-labelledby="range-title" band className="bg-parchment/50">
          <Container>
            <Reveal>
              <p className="text-eyebrow font-medium uppercase tracking-[0.28em] text-gold-ink">The range</p>
              <h2 id="range-title" className="mt-4 font-display text-4xl text-navy md:text-5xl">Find your <em className="text-gold-ink">oil.</em></h2>
            </Reveal>
            <RevealGroup as="ul" className="mt-10 grid gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
              {range.map((collection) => (
                <RevealItem as="li" key={collection.slug}>
                  <Link href={`/collections/${collection.slug}`} className="group flex h-full items-center justify-between gap-4 bg-surface px-7 py-6 transition-colors duration-500 hover:bg-ivory">
                    <span className="font-display text-2xl text-navy">{collection.title}</span>
                    <span className="grid size-9 shrink-0 place-items-center rounded-full border border-line text-gold-ink transition-[transform,background-color,border-color,color] duration-500 ease-luxe group-hover:rotate-45 group-hover:border-navy group-hover:bg-navy group-hover:text-gold-light">
                      <ArrowUpRight aria-hidden className="size-4" />
                    </span>
                  </Link>
                </RevealItem>
              ))}
            </RevealGroup>
          </Container>
        </Section>
      )}

      <Container className="flex flex-col items-center py-20 text-center md:py-28">
        <Ornament />
        <h2 className="mt-6 font-display text-4xl text-navy md:text-5xl">Find a place in <em className="text-gold-ink">your everyday.</em></h2>
        <p className="mt-5 max-w-lg text-sm leading-relaxed text-muted">Browse the full collection, compare packs and order straight from the press.</p>
        <ButtonLink href="/collections/all" variant="navy" className="mt-8">Shop All</ButtonLink>
        <p className="mt-6 text-xs text-muted">Film and photography are illustrative.</p>
      </Container>
    </>
  )
}
