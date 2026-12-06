import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowRight, Clock, Mail, MapPin, MessageCircle, Phone } from 'lucide-react'

import { Container } from '@/components/ui/container'
import { ButtonLink } from '@/components/ui/button'
import { PageIntro } from '@/features/content/components/page-intro'
import { ContactForm } from '@/features/content/components/contact-form'
import { getLocations, getStorefrontSettings } from '@/features/content/server/queries'
import { BranchCard } from '@/features/content/components/branch-card'

export const metadata: Metadata = { title: 'Contact', description: 'Product questions, orders, gifting and wholesale enquiries for Sanjay Double Kohlu Brand.', alternates: { canonical: '/pages/contact' } }

type Detail = { icon: typeof Mail; title: string; text: string; href?: string }

export default async function Page() {
  const [settings, branches] = await Promise.all([getStorefrontSettings(), getLocations()])
  // Each detail appears once it is filled in under Sanity > Site settings.
  const details: Detail[] = []
  if (settings.supportEmail) details.push({ icon: Mail, title: 'Email', text: settings.supportEmail, href: `mailto:${settings.supportEmail}` })
  if (settings.salesEmail && settings.salesEmail !== settings.supportEmail) details.push({ icon: Mail, title: 'Bulk & wholesale', text: settings.salesEmail, href: `mailto:${settings.salesEmail}` })
  for (const phone of settings.phoneNumbers) details.push({ icon: Phone, title: 'Phone', text: phone, href: `tel:${phone.replace(/[^\d+]/g, '')}` })
  if (settings.whatsappNumber) details.push({ icon: MessageCircle, title: 'WhatsApp', text: settings.whatsappNumber, href: `https://wa.me/${settings.whatsappNumber.replace(/\D/g, '')}` })
  if (settings.address) details.push({ icon: MapPin, title: 'Address', text: settings.address })
  if (settings.businessHours) details.push({ icon: Clock, title: 'Opening hours', text: settings.businessHours })

  return <>
    <PageIntro title="Get in touch" eyebrow="We would love to hear from you" description="A question about the collection, an order, a gifting idea, or a wholesale enquiry. Every conversation starts here." />
    <Container className="grid items-start gap-12 py-16 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20 md:py-24">
      <div>
        <p className="text-xs uppercase tracking-[0.25em] text-gold-ink">Here to help</p>
        <h2 className="mt-4 font-display text-4xl text-navy md:text-5xl">Good questions.<br /><em>Thoughtful answers.</em></h2>
        <p className="mt-5 text-sm leading-relaxed text-muted">For an order, include your order number (it starts with SDK-) so we can help quickly.</p>
        {details.length > 0 && (
          <div className="mt-8 divide-y divide-line border-y border-line">
            {details.map(({ icon: Icon, title, text, href }) => (
              <div key={`${title}-${text}`} className="flex gap-4 py-6">
                <Icon aria-hidden strokeWidth={1.25} className="size-6 shrink-0 text-gold-ink" />
                <div className="min-w-0">
                  <h3 className="text-sm font-medium text-navy">{title}</h3>
                  {href
                    ? <a href={href} className="mt-2 block wrap-break-word text-sm text-muted hover:text-navy">{text}</a>
                    : <p className="mt-2 whitespace-pre-line text-sm text-muted">{text}</p>}
                </div>
              </div>
            ))}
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
