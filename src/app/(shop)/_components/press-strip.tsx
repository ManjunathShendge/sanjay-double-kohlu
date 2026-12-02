import { Container } from '@/components/ui/container'
import { RevealGroup, RevealItem } from '@/components/ui/reveal'

import { LogoPlaceholder } from './social-proof'

export function PressStrip({ mentions }: { mentions: string[] }) {
  return (
    <section aria-labelledby="press-title" className="my-10 border-y border-line md:my-17.5">
      <Container className="flex flex-col items-center gap-6 py-12 md:flex-row md:gap-14">
        <h2 id="press-title" className="shrink-0 text-[0.65rem] font-medium uppercase tracking-[0.3em] text-gold-ink">
          As Featured In
        </h2>
        <RevealGroup as="ul" className="flex flex-1 flex-wrap items-center justify-center gap-x-12 gap-y-4 md:justify-between">
          {mentions.map((name, i) => (
            // Swap for <Image> logos (monochrome) once press mentions are confirmed.
            <RevealItem as="li" key={i} className="opacity-70 transition-opacity duration-500 hover:opacity-100">
              <LogoPlaceholder label={name} />
            </RevealItem>
          ))}
        </RevealGroup>
      </Container>
    </section>
  )
}
