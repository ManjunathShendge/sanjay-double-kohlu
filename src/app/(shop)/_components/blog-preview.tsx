import { Clock } from 'lucide-react'
import Link from 'next/link'

import { Container, Section } from '@/components/ui/container'
import { Honeycomb } from '@/components/ui/patterns'
import { ProductArt } from '@/components/ui/product-art'
import { RevealGroup, RevealItem } from '@/components/ui/reveal'
import { SectionHeading } from '@/components/ui/section-heading'

import type { posts as postsData } from '../_data/home'

export function BlogPreview({ posts }: { posts: typeof postsData }) {
  return (
    <Section aria-labelledby="blog-title">
      <Container>
        <SectionHeading id="blog-title" eyebrow="The Journal" title="From Our Kitchen" viewAllHref="/blog" viewAllLabel="All articles" />
        <RevealGroup as="ul" className="grid gap-6 md:grid-cols-3">
          {posts.map((post) => (
            <RevealItem as="li" key={post.href}>
              <article className="group relative flex h-full flex-col overflow-hidden rounded-card bg-surface shadow-card transition-all duration-300 hover:-translate-y-1.5 hover:shadow-lift">
                <div className="relative aspect-[16/10] overflow-hidden" style={{ backgroundColor: post.tint }}>
                  <Honeycomb tone="green" className="opacity-40" />
                  <div className="absolute inset-x-0 bottom-[-6%] mx-auto w-[46%] transition-transform duration-700 ease-out group-hover:-translate-y-2 group-hover:scale-105">
                    <ProductArt art={post.art} title="" />
                  </div>
                </div>
                <div className="flex flex-1 flex-col p-6">
                  <p className="w-fit rounded-full bg-honey-soft px-3 py-1 text-[0.7rem] font-semibold uppercase tracking-[0.12em] text-honey-ink">
                    {post.tag}
                  </p>
                  <h3 className="mt-4 font-display text-xl font-medium leading-snug text-forest">
                    {/* The whole card is clickable through this link's stretched overlay. */}
                    <Link href={post.href} className="after:absolute after:inset-0">
                      {post.title}
                    </Link>
                  </h3>
                  <p className="mt-auto flex items-center gap-1.5 pt-5 text-sm text-muted">
                    <Clock aria-hidden className="size-4" />
                    {post.readTime}
                  </p>
                </div>
              </article>
            </RevealItem>
          ))}
        </RevealGroup>
      </Container>
    </Section>
  )
}
