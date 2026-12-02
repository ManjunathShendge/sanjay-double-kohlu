import { Marquee } from '@/components/ui/marquee'

const promises = [
  'Kachi Ghani',
  'Double Kohlu Pressed',
  'Never Refined',
  'Pure Desi Ghee',
  'Small Batches',
  'Delivered Across India',
]

/** Slow serif marquee of brand promises, set on navy between the hero and the shop. */
export function PromiseBand() {
  return (
    <section aria-label="Our promises" className="border-y border-gold/25 bg-navy-deep py-5 text-white md:py-6">
      <Marquee
        label="Our promises"
        slow
        fadeEdges={false}
        itemClassName="gap-10 pr-10 md:gap-14 md:pr-14"
        items={[...promises, ...promises].map((text, i) => (
          <span key={i} aria-hidden={i >= promises.length || undefined} className="flex items-center gap-10 md:gap-14">
            <span className="whitespace-nowrap font-display text-2xl font-light italic tracking-wide md:text-3xl">{text}</span>
            <span aria-hidden className="size-2 rotate-45 bg-gold" />
          </span>
        ))}
      />
    </section>
  )
}
