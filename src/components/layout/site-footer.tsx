import { Mail, Phone } from 'lucide-react'
import Link from 'next/link'

import { Honeycomb } from '@/components/ui/patterns'
import { brand } from '@/lib/config/brand'

import { Logo } from './logo'

const columns = [
  {
    title: 'Shop',
    links: [
      { label: 'Kachi Ghani Mustard Oil', href: '/collections/mustard-oil' },
      { label: 'Desi Ghee', href: '/collections/desi-ghee' },
      { label: 'Cold-Pressed Oils', href: '/collections/cold-pressed-oils' },
      { label: 'Bulk & Tins', href: '/collections/bulk' },
      { label: 'Gift Packs', href: '/collections/gifting' },
    ],
  },
  {
    title: 'Help',
    links: [
      { label: 'Shipping', href: '/policies/shipping-policy' },
      { label: 'Returns', href: '/policies/refund-policy' },
      { label: 'Track Order', href: '/account/orders' },
      { label: 'FAQ', href: '/pages/faqs' },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'About', href: '/pages/our-story' },
      { label: 'Contact', href: '/pages/contact' },
      { label: 'Wholesale & B2B', href: '/pages/wholesale' },
      { label: 'Blog', href: '/blog' },
    ],
  },
]

const payments = ['UPI', 'Visa', 'Mastercard', 'Razorpay']

export function SiteFooter() {
  return (
    <footer className="relative overflow-hidden bg-forest text-white/80">
      <Honeycomb tone="white" className="opacity-40 mask-[linear-gradient(to_bottom,black,transparent_60%)]" />
      <div className="relative mx-auto max-w-7xl px-6 pb-10 pt-16 md:pt-20">
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-3 lg:grid-cols-[1.4fr_1fr_1fr_1fr_1.4fr] lg:gap-12">
          <div className="col-span-2 max-w-xs md:col-span-3 lg:col-span-1">
            <Logo tone="light" />
            <p className="mt-5 text-sm leading-relaxed">
              {brand.description}
            </p>
          </div>

          {columns.map((col) => (
            <nav key={col.title} aria-label={col.title}>
              <h2 className="mb-4 font-display text-lg text-white">{col.title}</h2>
              <ul className="space-y-2.5 text-sm">
                {col.links.map((link) => (
                  <li key={link.label}>
                    <Link href={link.href} className="hover:text-honey">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}

          <div className="col-span-2 md:col-span-3 lg:col-span-1">
            <h2 className="mb-4 font-display text-lg text-white">Contact &amp; Social</h2>
            <ul className="space-y-3 text-sm">
              <li className="flex items-start gap-2.5">
                <Mail aria-hidden className="mt-0.5 size-4 shrink-0 text-honey" />
                {/* Placeholder until the client confirms contact details. */}
                <span>{brand.supportEmail}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Phone aria-hidden className="mt-0.5 size-4 shrink-0 text-honey" />
                <span>{brand.supportPhone}</span>
              </li>
            </ul>
            <ul className="mt-5 flex flex-wrap gap-2">
              {brand.socials.map((s) => (
                <li key={s.label}>
                  <a
                    href={s.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block rounded-full border border-white/25 px-3 py-1.5 text-xs font-medium hover:border-honey hover:text-honey"
                  >
                    {s.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-14 flex flex-col gap-5 border-t border-white/15 pt-6 text-xs md:flex-row md:items-center md:justify-between">
          <p>© {brand.legalName} All rights reserved.</p>
          <div className="flex items-center gap-3">
            <span className="sr-only">We accept</span>
            <ul className="flex flex-wrap gap-2" aria-label="Payment methods">
              {payments.map((p) => (
                <li
                  key={p}
                  className="rounded-md bg-white px-2.5 py-1 text-[0.7rem] font-bold tracking-wide text-forest"
                >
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
