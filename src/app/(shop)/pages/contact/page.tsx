import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowRight, Clock, Mail, MessageCircle, Phone } from 'lucide-react'

import { Container } from '@/components/ui/container'
import { ButtonLink } from '@/components/ui/button'
import { PageIntro } from '@/features/content/components/page-intro'
import { ContactForm } from '@/features/content/components/contact-form'
import { getLocations, getStorefrontSettings } from '@/features/content/server/queries'
import { BranchCard } from '@/features/content/components/branch-card'
import { SocialIcon } from '@/components/layout/social-icon'
import { brand } from '@/lib/config/brand'

export const metadata: Metadata = { title: 'Contact', description: 'Product questions, orders, gifting and wholesale enquiries for Sanjay Double Kohlu Brand.', alternates: { canonical: '/pages/contact' } }

type Detail = { icon: typeof Mail; title: string; text: string; href?: string }

const chip = 'inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3.5 py-2 text-sm text-navy transition-colors hover:border-navy hover:bg-navy hover:text-white focus-visible:border-navy'

export default async function Page() {
  const [settings, branches] = await Promise.all([getStorefrontSettings(), getLocations()])
  // Each detail appears once it is filled in under Sanity > Site settings.
  const details: Detail[] = []
  if (settings.supportEmail) details.push({ icon: Mail, title: 'Email', text: settings.supportEmail, href: `mailto:${settings.supportEmail}` })
  if (settings.salesEmail && settings.salesEmail !== settings.supportEmail) details.push({ icon: Mail, title: 'Bulk & wholesale', text: settings.salesEmail, href: `mailto:${settings.salesEmail}` })
  const hours: Detail[] = settings.businessHours ? [{ icon: Clock, title: 'Opening hours', text: settings.businessHours }] : []
  const hasNumbers = settings.phoneNumbers.length > 0 || Boolean(settings.whatsappNumber)
  const row = ({ icon: Icon, title, text, href }: Detail) => (
    <div key={`${title}-${text}`} className="flex gap-4 py-6">
      <Icon aria-hidden strokeWidth={1.25} className="size-6 shrink-0 text-gold-ink" />
      <div className="min-w-0">
        <h3 className="text-sm font-medium text-navy">{title}</h3>
        {href
          ? <a href={href} className="mt-2 block wrap-break-word text-sm text-muted hover:text-navy">{text}</a>
          : <p className="mt-2 whitespace-pre-line text-sm text-muted">{text}</p>}
      </div>
    </div>
  )

  return <>
    <PageIntro title="Get in touch" eyebrow="We would love to hear from you" description="A question about the collection, an order, a gifting idea, or a wholesale enquiry. Every conversation starts here." />
    <Container className="grid items-start gap-12 py-16 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20 md:py-24">
      <div>
        <p className="text-xs uppercase tracking-[0.25em] text-gold-ink">Here to help</p>
        <h2 className="mt-4 font-display text-4xl text-navy md:text-5xl">Good questions.<br /><em>Thoughtful answers.</em></h2>
        <p className="mt-5 text-sm leading-relaxed text-muted">For an order, include your order number (it starts with SDK-) so we can help quickly.</p>
        {(details.length > 0 || hasNumbers || hours.length > 0 || settings.socialLinks.length > 0) && (
          <div className="mt-8 divide-y divide-line border-y border-line">
            {details.map(row)}
            {hasNumbers && (
              <div className="flex gap-4 py-6">
                <Phone aria-hidden strokeWidth={1.25} className="size-6 shrink-0 text-gold-ink" />
                <div className="min-w-0">
                  <h3 className="text-sm font-medium text-navy">Call or WhatsApp</h3>
                  <ul className="mt-3 flex flex-wrap gap-2">
                    {settings.phoneNumbers.map((phone) => (
                      <li key={phone}>
                        <a href={`tel:${phone.replace(/[^\d+]/g, '')}`} className={chip}>
                          <Phone aria-hidden className="size-3.5" />{phone}
                        </a>
                      </li>
                    ))}
                    {settings.whatsappNumber && (
                      <li>
                        <a href={`https://wa.me/${settings.whatsappNumber.replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer" className={chip}>
                          <MessageCircle aria-hidden className="size-3.5" />WhatsApp
                        </a>
                      </li>
                    )}
                  </ul>
                </div>
              </div>
            )}
            {hours.map(row)}
            {settings.socialLinks.length > 0 && (
              <div className="py-6">
                <h3 className="text-sm font-medium text-navy">Follow us</h3>
                <ul aria-label="Follow us" className="mt-3 flex flex-wrap gap-3">
                  {settings.socialLinks.map((link) => (
                    <li key={link.url}>
                      <a
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`${brand.name} on ${link.platform}`}
                        title={link.platform}
                        className="group grid size-11 place-items-center rounded-full border border-navy/25 bg-surface text-navy transition-[transform,background-color,border-color,color] duration-500 ease-luxe hover:-translate-y-1 hover:border-gold hover:bg-gold hover:text-navy-ink focus-visible:-translate-y-1 focus-visible:border-gold"
                      >
                        <SocialIcon platform={link.platform} className="size-4.5transition-transform duration-500 ease-luxe group-hover:scale-110" />
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
        <div className="mt-9">
          <h3 className="font-display text-3xl text-navy">An answer may be close by.</h3>
          <p className="mt-3 text-sm leading-relaxed text-muted">Find answers about pack sizes, ordering and payment.</p>
          <ButtonLink href="/pages/faqs" variant="outline" className="mt-6">Read the FAQ</ButtonLink>
        </div>
      </div>
      <ContactForm />
    </Container>
    {branches.length > 0 && <section aria-labelledby="contact-locations-title" className="border-t border-line bg-parchment/40 py-16 md:py-24">
      <Container>
        <div className="mb-10 flex flex-col gap-5 md:mb-14 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.25em] text-gold-ink">Visit us in person</p>
            <h2 id="contact-locations-title" className="mt-4 font-display text-4xl text-navy md:text-5xl">Our {branches.length} <em className="text-gold-ink">locations.</em></h2>
            <p className="mt-4 max-w-lg text-sm leading-relaxed text-muted">Drop by any branch across Delhi, or use our Shahdara point for free home delivery.</p>
          </div>
          <Link href="/pages/locations" className="inline-flex min-h-12 shrink-0 items-center gap-3 self-start rounded-btn border border-navy px-6 py-3 text-sm font-medium text-navy transition-colors hover:bg-navy hover:text-white md:self-auto">
            See them on the map<ArrowRight aria-hidden className="size-4" />
          </Link>
        </div>
        <ul className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {branches.map(branch => <li key={branch.id}><BranchCard branch={branch} /></li>)}
        </ul>
      </Container>
    </section>}
  </>
}
