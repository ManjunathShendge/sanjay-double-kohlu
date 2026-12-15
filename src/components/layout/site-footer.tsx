import { Clock, Mail, MapPin, Phone } from 'lucide-react'
import Link from 'next/link'

import { Ornament } from '@/components/ui/ornament'
import { brand } from '@/lib/config/brand'

import { Logo } from './logo'
import { SocialIcon } from './social-icon'
import type { CatalogCollection } from '@/features/catalog/model'
import type { StorefrontSettings } from '@/features/content/server/queries'

const helpLinks = [
  { label: 'FAQ', href: '/pages/faqs' },
  { label: 'Contact', href: '/pages/contact' },
  { label: 'My orders', href: '/account' },
  { label: 'Delete account', href: '/pages/delete-account' },
]

const companyLinks = [
  { label: 'Our Story', href: '/pages/our-story' },
  { label: 'Our Locations', href: '/pages/locations' },
  { label: 'Wholesale enquiries', href: '/pages/contact' },
]

const payments = ['UPI', 'Visa', 'Mastercard', 'Razorpay']

export function SiteFooter({ collections, settings }: { collections: CatalogCollection[]; settings: StorefrontSettings }) {
  const displayedColumns = [
    { title: 'Shop', links: [{ label: 'Shop All', href: '/collections/all' }, ...collections.filter(c => c.showInNavigation).slice(0, 5).map(c => ({ label: c.title, href: `/collections/${c.slug}` }))] },
    // Policy links appear as soon as each policy page is published in Sanity.
    { title: 'Help', links: [...helpLinks, ...settings.policies.map((page) => ({ label: page.title, href: `/policies/${page.slug}` }))] },
    { title: 'Company', links: companyLinks },
  ]
  // WhatsApp leads the social icons, as on the contact page; it uses the number in Site settings.
  const whatsapp = settings.whatsappNumber?.replace(/\D/g, '')
  const social = [...(whatsapp ? [{ platform: 'WhatsApp', url: `https://wa.me/${whatsapp}` }] : []), ...settings.socialLinks]
  const phone = settings.phoneNumbers[0]
  return (
    <footer className="relative overflow-hidden bg-navy-ink text-white/70">
      {/* Gold hairline along the top edge. */}
      <div aria-hidden className="h-px bg-linear-to-r from-transparent via-gold/70 to-transparent" />
      <div className="relative mx-auto max-w-340 px-5 pb-10 pt-20 sm:px-8 md:pt-28 lg:px-14">
        <div className="mb-16 flex flex-col items-center text-center md:mb-20">
          <p className="max-w-3xl font-display text-4xl font-light leading-tight text-white md:text-6xl">
            Pure oils &amp; desi ghee, <em className="text-foil">the kohlu way.</em>
          </p>
          <Ornament tone="light" className="mt-8" />
        </div>

        <div className="grid grid-cols-2 gap-x-6 gap-y-12 border-t border-white/10 pt-16 md:grid-cols-3 lg:grid-cols-[1.5fr_1fr_1fr_1fr_1.4fr] lg:gap-12">
          <div className="col-span-2 max-w-xs md:col-span-3 lg:col-span-1">
            <Logo tone="light" />
            <p className="mt-6 text-sm font-light leading-relaxed">{brand.description}</p>
            {social.length > 0 && (
              <ul aria-label="Follow us" className="mt-7 flex flex-wrap gap-3">
                {social.map((s) => (
                  <li key={s.url}>
                    <a
                      href={s.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`${brand.name} on ${s.platform}`}
                      title={s.platform}
                      className="group grid size-11 place-items-center rounded-full border border-white/20 text-white/80 transition-[transform,background-color,border-color,color,box-shadow] duration-500 ease-luxe hover:-translate-y-1 hover:border-gold hover:bg-gold hover:text-navy-ink hover:shadow-[0_10px_28px_-8px_rgb(201_162_74/0.6)] focus-visible:-translate-y-1 focus-visible:border-gold"
                    >
                      <SocialIcon platform={s.platform} className="size-[18px] transition-transform duration-500 ease-luxe group-hover:scale-110" />
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {displayedColumns.map((col) => (
            <nav key={col.title} aria-label={col.title}>
              <h2 className="mb-5 text-eyebrow font-medium uppercase tracking-[0.3em] text-gold-light">{col.title}</h2>
              <ul className="space-y-3 text-sm font-light">
                {col.links.map((link) => (
                  <li key={link.label}>
                    <Link href={link.href} className="transition-colors duration-300 hover:text-gold-light">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}

          <div className="col-span-2 md:col-span-3 lg:col-span-1">
            <h2 className="mb-5 text-eyebrow font-medium uppercase tracking-[0.3em] text-gold-light">Contact</h2>
            <ul className="space-y-3 text-sm font-light">
              {settings.supportEmail && (
                <li className="flex items-start gap-2.5">
                  <Mail aria-hidden strokeWidth={1.5} className="mt-0.5 size-4 shrink-0 text-gold" />
                  <a href={`mailto:${settings.supportEmail}`} className="break-all hover:text-gold-light">{settings.supportEmail}</a>
                </li>
              )}
              {phone && (
                <li className="flex items-start gap-2.5">
                  <Phone aria-hidden strokeWidth={1.5} className="mt-0.5 size-4 shrink-0 text-gold" />
                  <a href={`tel:${phone.replace(/[^\d+]/g, '')}`} className="hover:text-gold-light">{phone}</a>
                </li>
              )}
              {settings.address && (
                <li className="flex items-start gap-2.5">
                  <MapPin aria-hidden strokeWidth={1.5} className="mt-0.5 size-4 shrink-0 text-gold" />
                  <span className="whitespace-pre-line">{settings.address}</span>
                </li>
              )}
              {settings.businessHours && (
                <li className="flex items-start gap-2.5">
                  <Clock aria-hidden strokeWidth={1.5} className="mt-0.5 size-4 shrink-0 text-gold" />
                  <span>{settings.businessHours}</span>
                </li>
              )}
              {!settings.supportEmail && !phone && (
                <li><Link href="/pages/contact" className="hover:text-gold-light">Send us a message</Link></li>
              )}
            </ul>
          </div>
        </div>

        <div className="mt-16 flex flex-col gap-5 border-t border-white/10 pt-6 text-xs font-light md:flex-row md:items-center md:justify-between">
          <p>© {brand.legalName} All rights reserved.</p>
          <div className="flex items-center gap-3">
            <span className="sr-only">We accept</span>
            <ul className="flex flex-wrap gap-2" aria-label="Payment methods">
              {payments.map((p) => (
                <li key={p} className="border border-white/15 px-2.5 py-1 text-micro font-medium uppercase tracking-[0.16em] text-white/80">
                  {p}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </footer>
  )
}
