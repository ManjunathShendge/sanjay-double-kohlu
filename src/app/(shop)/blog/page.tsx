import type { Metadata } from 'next'

import { Container } from '@/components/ui/container'
import { PageIntro } from '@/features/content/components/page-intro'
import { getPosts } from '@/features/content/server/queries'
import { publishedFetchOptions } from '@/sanity/lib/live'

import { Journal } from '../_components/journal'

export const metadata: Metadata = {
  title: 'Recipes & journal',
  description: 'Recipes, cooking tips and stories about kachi ghani mustard oil, cold-pressed oils and desi ghee.',
  alternates: { canonical: '/blog' },
}

export default async function BlogPage() {
  const posts = await getPosts(publishedFetchOptions, 1, 30)
  return (
    <>
      <PageIntro title="Journal" eyebrow="Recipes & stories" description="Recipes, cooking tips and stories from our kitchen and our kohlu." />
      {posts.length ? (
        <Journal posts={posts} />
      ) : (
        <Container className="py-24 text-center">
          <p className="font-display text-3xl text-navy">The first recipes are on their way.</p>
          <p className="mt-3 text-muted">Check back soon.</p>
        </Container>
      )}
    </>
  )
}
