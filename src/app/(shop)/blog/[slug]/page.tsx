import type { Metadata } from 'next'
import { ArrowLeft } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'

import { Container } from '@/components/ui/container'
import { RichText } from '@/features/content/components/rich-text'
import { getPost, getPostSlugs } from '@/features/content/server/queries'
import { urlFor } from '@/sanity/lib/image'
import { publishedFetchOptions } from '@/sanity/lib/live'

type Props = { params: Promise<{ slug: string }> }

// Articles are written and published in Sanity Studio.
export async function generateStaticParams() {
  const posts = await getPostSlugs()
  return posts.length ? posts.map(({ slug }) => ({ slug })) : [{ slug: '__no_posts__' }]
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const post = await getPost(slug, publishedFetchOptions)
  if (!post) notFound()
  return {
    title: post.seo?.metaTitle || post.title,
    description: post.seo?.metaDescription || post.excerpt || undefined,
    robots: post.seo?.noIndex ? { index: false } : undefined,
    alternates: { canonical: `/blog/${slug}` },
  }
}

export default function Page({ params }: Props) {
  return (
    <Suspense fallback={<Container className="py-16"><div role="status" aria-label="Loading article" className="mx-auto h-96 max-w-3xl animate-pulse rounded-card bg-parchment motion-reduce:animate-none" /></Container>}>
      <Article params={params} />
    </Suspense>
  )
}

async function Article({ params }: Props) {
  const { slug } = await params
  const post = await getPost(slug, publishedFetchOptions)
  if (!post) notFound()
  const published = post.publishedAt
    ? new Date(post.publishedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' })
    : null
  return (
    <Container className="py-12 md:py-20">
      <article className="mx-auto max-w-3xl">
        <Link href="/blog" className="group inline-flex items-center gap-2 text-sm text-gold-ink">
          <ArrowLeft aria-hidden className="size-4 transition-transform duration-500 ease-luxe group-hover:-translate-x-1" /> All articles
        </Link>
        {published && <p className="mt-8 text-micro font-medium uppercase tracking-[0.24em] text-gold-ink">{published}</p>}
        <h1 className="mt-3 font-display text-5xl font-light leading-[1.05] text-navy md:text-6xl">{post.title}</h1>
        {post.excerpt && <p className="mt-5 text-lg font-light leading-relaxed text-muted">{post.excerpt}</p>}
        {post.coverImage?.asset && (
          <div className="relative mt-10 aspect-video overflow-hidden rounded-card bg-parchment">
            <Image src={urlFor(post.coverImage).width(1400).height(788).fit('crop').url()} alt={post.coverImage.alt ?? ''} fill preload sizes="(min-width: 768px) 768px, 100vw" className="object-cover" />
          </div>
        )}
        <div className="mt-10">
          <RichText value={post.body} />
        </div>
      </article>
    </Container>
  )
}
