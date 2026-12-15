import { ArrowRight, ShoppingBag, Store } from 'lucide-react'
import Link from 'next/link'
import { Fragment } from 'react'

import { SocialIcon } from '@/components/layout/social-icon'
import { buttonClasses } from '@/components/ui/button'
import { Container, Section } from '@/components/ui/container'
import { RevealGroup, RevealItem } from '@/components/ui/reveal'
import { SectionHeading } from '@/components/ui/section-heading'
import { getLocations } from '@/features/content/server/queries'
import { cn } from '@/lib/utils/format'

const WHATSAPP_ORDER_NUMBER = '918076753352'
const WHATSAPP_ORDER_MESSAGE = 'Hello Sanjay Kohlu Wale, I want to order pure cold pressed oil and ghee.'

/** The three ways to buy (online, on WhatsApp or in a store), set just above the store list. */
export async function ShopWays() {
  const branches = await getLocations()
  const ways = [
    {
      key: 'online',
      icon: <ShoppingBag aria-hidden className="size-6" strokeWidth={1.4} />,
      title: 'Shop Online',
      text: 'Browse the full range of oils and ghee, and pay securely online.',
      cta: 'Shop now',
      href: '/collections/all',
      external: false,
    },
    {
      key: 'whatsapp',
      icon: <SocialIcon platform="WhatsApp" className="size-6" />,
      title: 'Shop on WhatsApp',
      text: 'Message us with what you need and we will take your order on chat.',
      cta: 'Chat on WhatsApp',
      href: `https://wa.me/${WHATSAPP_ORDER_NUMBER}?text=${encodeURIComponent(WHATSAPP_ORDER_MESSAGE)}`,
      external: true,
    },
    {
      key: 'visit',
      icon: <Store aria-hidden className="size-6" strokeWidth={1.4} />,
      title: 'Visit Us',
      text: branches.length > 1 ? `Walk into any of our ${branches.length} stores across Delhi.` : 'Walk into our store in Delhi.',
      cta: 'Find a store',
      href: branches.length ? '#visit-us' : '/pages/contact',
      external: false,
    },
  ]

  return (
    <Section aria-labelledby="shop-ways-title" className="pb-0 md:pb-0">
      <Container>
        <SectionHeading id="shop-ways-title" eyebrow="Order your way" title="Three Ways" italic="to Shop" align="center" />
        <RevealGroup as="ul" className="grid items-stretch gap-4 lg:grid-cols-[1fr_auto_1fr_auto_1fr] lg:gap-6">
          {ways.map((way, i) => (
            <Fragment key={way.key}>
              {i > 0 && (
                <li aria-hidden className="flex items-center justify-center gap-4 lg:flex-col">
                  <span className="h-px w-12 bg-gold/40 lg:h-12 lg:w-px" />
                  <span className="font-display text-xl italic text-gold-ink">or</span>
                  <span className="h-px w-12 bg-gold/40 lg:h-12 lg:w-px" />
                </li>
              )}
              <RevealItem as="li">
                <article
                  aria-labelledby={`shop-way-${way.key}`}
                  className={cn(
                    'flex h-full flex-col items-center rounded-card border p-8 text-center transition-[border-color,box-shadow] duration-300 motion-reduce:transition-none md:p-10',
                    way.key === 'whatsapp' ? 'border-navy bg-navy text-white' : 'border-line bg-surface hover:border-gold hover:shadow-card',
                  )}
                >
                  <span
                    className={cn(
                      'grid size-14 place-items-center rounded-full',
                      way.key === 'whatsapp' ? 'bg-[#25D366] text-white' : 'bg-yellow text-navy-ink',
                    )}
                  >
                    {way.icon}
                  </span>
                  <h3 id={`shop-way-${way.key}`} className={cn('mt-6 font-display text-3xl', way.key !== 'whatsapp' && 'text-navy')}>
                    {way.title}
                  </h3>
                  <p className={cn('mt-3 max-w-xs text-sm leading-relaxed', way.key === 'whatsapp' ? 'text-white/75' : 'text-muted')}>{way.text}</p>
                  {way.external ? (
                    <a
                      href={way.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`${way.cta} (opens in a new tab)`}
                      className="mt-8 inline-flex h-11 items-center gap-2.5 rounded-btn bg-[#25D366] px-6 text-label font-medium uppercase tracking-[0.2em] text-white transition-[filter] hover:brightness-95"
                    >
                      <SocialIcon platform="WhatsApp" className="size-4" />
                      {way.cta}
                    </a>
                  ) : (
                    <Link href={way.href} className={buttonClasses('outline', 'md', 'group mt-8')}>
                      {way.cta}
                      <ArrowRight aria-hidden className="size-4 transition-transform duration-500 group-hover:translate-x-1 motion-reduce:transform-none" />
                    </Link>
                  )}
                </article>
              </RevealItem>
            </Fragment>
          ))}
        </RevealGroup>
      </Container>
    </Section>
  )
}
