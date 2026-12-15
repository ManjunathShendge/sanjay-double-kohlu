import type { Metadata } from 'next'
import { Container } from '@/components/ui/container'
import { ButtonLink } from '@/components/ui/button'
import { PageIntro } from '@/features/content/components/page-intro'
import { FaqList } from '@/features/content/components/faq-list'
import { faqGroups } from '@/features/content/faqs'
export const metadata: Metadata = {title:'Frequently Asked Questions',description:'Answers about our collection, pack sizes, ordering and payment at Sanjay Kohlu Wale India Private Limited.',alternates:{canonical:'/pages/faqs'}}
export default function Page() { return <><PageIntro title="A little clarity." eyebrow="Frequently asked questions" description="From choosing your pack to exploring the collection. Find the details that help you make a considered choice." /><Container className="grid items-start gap-10 py-16 lg:grid-cols-[240px_1fr] lg:gap-20 md:py-24"><aside><p className="text-xs uppercase tracking-[0.22em] text-gold-ink">Find your answer</p><nav aria-label="FAQ topics" className="mt-5 flex flex-col border-t border-line">{faqGroups.map(g=><a key={g.id} href={`#${g.id}`} className="min-h-12 border-b border-line py-4 text-sm text-navy hover:text-gold-ink">{g.title}</a>)}</nav><div className="mt-8 bg-parchment/60 p-6"><h2 className="font-display text-3xl text-navy">Still curious?</h2><p className="mt-3 text-sm leading-relaxed text-muted">Visit our contact page for product and wholesale enquiries.</p><ButtonLink href="/pages/contact" variant="outline" className="mt-5 px-4">Contact us</ButtonLink></div></aside><FaqList /></Container></> }
