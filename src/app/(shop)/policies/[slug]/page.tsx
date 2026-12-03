import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { Container } from '@/components/ui/container'
import { PageIntro } from '@/features/content/components/page-intro'
import { RichText } from '@/features/content/components/rich-text'
import { getPolicyPage, getStorefrontSettings } from '@/features/content/server/queries'

type Props = { params: Promise<{ slug: string }> }

// Policy pages (shipping, refunds, privacy, terms) are written and published in Sanity Studio.
export async function generateStaticParams() {
  const { policies } = await getStorefrontSettings()
  return policies.length ? policies.map(({ slug }) => ({ slug })) : [{ slug: '__no_policies__' }]
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const page = await getPolicyPage(slug)
  if (!page?.title) notFound()
  return {
    title: page.seo?.metaTitle || page.title,
    description: page.seo?.metaDescription || `${page.title} for Sanjay Double Kohlu.`,
    robots: page.seo?.noIndex ? { index: false } : undefined,
    alternates: { canonical: `/policies/${slug}` },
  }
}

export default async function Page({ params }: Props) {
  const { slug } = await params
  const page = await getPolicyPage(slug)
  if (!page?.title) notFound()
  const updated = new Date(page._updatedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' })
  return (
    <>
      <PageIntro title={page.title} eyebrow="Store policies" description={`Last updated ${updated}.`} />
      <Container className="py-14 md:py-20">
        <article className="mx-auto max-w-3xl">
          <RichText value={page.body} />
        </article>
      </Container>
    </>
  )
}
