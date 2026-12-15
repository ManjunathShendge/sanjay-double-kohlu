import { Marquee } from '@/components/ui/marquee'

const promises = [
  'कच्ची घानी',
  'डबल कोल्हू पेराई',
  'कभी रिफ़ाइंड नहीं',
  'शुद्ध देसी घी',
  'छोटे बैच में तैयार',
  'पूरे भारत में डिलीवरी',
]

/** Slow marquee of brand promises in Hindi, set on the logo yellow. Devanagari is set upright and unspaced, as slanting and tracking break its joined headline. */
export function PromiseBand() {
  return (
    <section lang="hi" aria-label="Our promises" className="border-y border-gold/40 bg-yellow py-5 text-navy-ink md:py-6">
      <Marquee
        label="Our promises"
        slow
        fadeEdges={false}
        itemClassName="gap-10 pr-10 md:gap-14 md:pr-14"
        items={[...promises, ...promises].map((text, i) => (
          <span key={i} aria-hidden={i >= promises.length || undefined} className="flex items-center gap-10 md:gap-14">
            <span className="whitespace-nowrap text-xl font-normal md:text-2xl">{text}</span>
            <span aria-hidden className="size-2 rotate-45 bg-crimson" />
          </span>
        ))}
      />
    </section>
  )
}
