import { ArrowRight } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'

import { Container, Section } from '@/components/ui/container'
import { RevealGroup, RevealItem } from '@/components/ui/reveal'
import { SectionHeading } from '@/components/ui/section-heading'
import type { POSTS_QUERY_RESULT } from '@/sanity/types'
import { urlFor } from '@/sanity/lib/image'

const date = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' })

/** The newest recipes and articles. Renders nothing until a post is published. */
export function Journal({ posts }: { posts: POSTS_QUERY_RESULT }) {
  if (!posts.length) return null
  return (
    <Section aria-labelledby="journal-title">
      <Container>
        <SectionHeading id="journal-title" eyebrow="Recipes & journal" title="From Our" italic="Kitchen" viewAllHref="/blog" viewAllLabel="All articles" />
        <RevealGroup as="ul" className="grid gap-10 md:grid-cols-3 md:gap-8">
          {posts.map((post, i) => (
            <RevealItem as="li" key={post._id} className={i === 1 ? 'md:mt-16' : undefined}>
              <article className="group relative flex h-full flex-col">
                <div className="relative aspect-4/5 overflow-hidden rounded-card bg-parchment">
                  {post.coverImage?.asset && (
                    <Image
                      src={urlFor(post.coverImage).width(900).height(1125).fit('crop').url()}
                      alt={post.coverImage.alt ?? ''}
                      fill
                      sizes="(min-width: 768px) 33vw, 100vw"
                      className="object-cover transition-transform duration-[1.8s] ease-luxe group-hover:scale-[1.08]"
                    />
                  )}
                  <span aria-hidden className="absolute inset-0 bg-navy-ink/0 transition-colors duration-700 group-hover:bg-navy-ink/20" />
                  <span aria-hidden className="pointer-events-none absolute inset-3 border border-gold-light/0 transition-colors duration-700 group-hover:border-gold-light/50" />
                </div>
                {post.publishedAt && <p className="mt-6 text-micro font-medium uppercase tracking-[0.24em] text-gold-ink">{date.format(new Date(post.publishedAt))}</p>}
                <h3 className="mt-2 font-display text-2xl leading-snug text-navy md:text-[1.7rem]">
                  <Link href={`/blog/${post.slug}`} className="after:absolute after:inset-0">
                    {post.title}
                  </Link>
                </h3>
                {post.excerpt && <p className="mt-3 line-clamp-3 font-light leading-relaxed text-muted">{post.excerpt}</p>}
                <span className="mt-5 inline-flex items-center gap-2 text-label font-medium uppercase tracking-[0.2em] text-navy">
                  <span className="border-b border-gold/60 pb-0.5 transition-colors duration-500 group-hover:border-navy">Read</span>
                  <ArrowRight aria-hidden className="size-3.5 transition-transform duration-500 ease-luxe group-hover:translate-x-1.5" />
                </span>
              </article>
            </RevealItem>
          ))}
        </RevealGroup>
      </Container>
    </Section>
  )
}
