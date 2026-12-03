import { PortableText, type PortableTextComponents } from 'next-sanity'
import Link from 'next/link'

import type { BlockContent } from '@/sanity/types'

const components: PortableTextComponents = {
  block: {
    normal: ({ children }) => <p className="mt-5 text-base leading-relaxed text-muted">{children}</p>,
    h2: ({ children }) => <h2 className="mt-12 font-display text-3xl text-navy md:text-4xl">{children}</h2>,
    h3: ({ children }) => <h3 className="mt-8 font-display text-2xl text-navy">{children}</h3>,
    blockquote: ({ children }) => <blockquote className="mt-6 border-l-2 border-gold pl-5 italic text-navy">{children}</blockquote>,
  },
  list: {
    bullet: ({ children }) => <ul className="mt-5 list-disc space-y-2 pl-6 text-muted">{children}</ul>,
    number: ({ children }) => <ol className="mt-5 list-decimal space-y-2 pl-6 text-muted">{children}</ol>,
  },
  marks: {
    strong: ({ children }) => <strong className="font-medium text-navy">{children}</strong>,
    link: ({ value, children }) => {
      const href = typeof value?.href === 'string' ? value.href : ''
      if (href.startsWith('/')) return <Link href={href} className="text-gold-ink underline underline-offset-4">{children}</Link>
      return <a href={href} className="text-gold-ink underline underline-offset-4" rel="noopener noreferrer">{children}</a>
    },
  },
  // Policy text is words only; images in rich text are not rendered here.
  types: { image: () => null },
}

export function RichText({ value }: { value: BlockContent | null | undefined }) {
  if (!value?.length) return null
  return <PortableText value={value} components={components} />
}
