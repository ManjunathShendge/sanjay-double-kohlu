import { ArrowRight } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'

import { Container, Section } from '@/components/ui/container'
import { RevealGroup, RevealItem } from '@/components/ui/reveal'
import { SectionHeading } from '@/components/ui/section-heading'

import type { posts as postsData } from '../_data/home'

export function BlogPreview({ posts }: { posts: typeof postsData }) {
  return (
    <Section aria-labelledby="blog-title">
      <Container>
        <SectionHeading id="blog-title" eyebrow="The Journal" title="From Our" italic="Kitchen" viewAllHref="/blog" viewAllLabel="All articles" />
        <RevealGroup as="ul" className="grid gap-10 md:grid-cols-3 md:gap-8">
          {posts.map((post, i) => (
            <RevealItem as="li" key={post.href} className={i === 1 ? 'md:mt-16' : undefined}>
              <article className="group relative flex h-full flex-col">
                <div className="relative aspect-4/5 overflow-hidden rounded-card bg-parchment">
                  <Image
                    src={post.image.src}
                    alt=""
                    fill
                    sizes="(min-width: 768px) 33vw, 100vw"
                    className="object-cover transition-transform duration-[1.8s] ease-luxe group-hover:scale-[1.08]"
                  />
                  <span className="absolute inset-0 bg-navy-ink/0 transition-colors duration-700 group-hover:bg-navy-ink/20" />
                  <span className="absolute left-5 top-5 bg-ivory/95 px-3 py-1.5 text-[0.6rem] font-medium uppercase tracking-[0.24em] text-navy backdrop-blur">
                    {post.tag}
                  </span>
                </div>
                <div className="flex flex-1 flex-col pt-6">
                  <p className="text-[0.65rem] uppercase tracking-[0.24em] text-muted">{post.readTime}</p>
                  <h3 className="mt-3 font-display text-[1.7rem] font-light leading-snug text-navy">
                    {/* The whole card is clickable through this link's stretched overlay. */}
                    <Link href={post.href} className="bg-linear-to-r from-gold to-gold bg-size-[0%_1px] bg-bottom-left bg-no-repeat transition-[background-size] duration-700 ease-luxe after:absolute after:inset-0 group-hover:bg-size-[100%_1px]">
                      {post.title}
                    </Link>
                  </h3>
                  <span aria-hidden className="mt-5 inline-flex items-center gap-2 text-[0.68rem] font-medium uppercase tracking-[0.24em] text-gold-ink">
                    Read the article
                    <ArrowRight className="size-3.5 transition-transform duration-500 group-hover:translate-x-1.5" />
                  </span>
                </div>
              </article>
            </RevealItem>
          ))}
        </RevealGroup>
      </Container>
    </Section>
  )
}
