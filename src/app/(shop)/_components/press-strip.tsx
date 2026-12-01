import { Container } from '@/components/ui/container'
import { RevealGroup, RevealItem } from '@/components/ui/reveal'

import { LogoPlaceholder } from './social-proof'

export function PressStrip({ mentions }: { mentions: string[] }) {
  return (
    <section aria-labelledby="press-title" className="my-6 border-y border-line md:my-10">
      <Container className="flex flex-col items-center gap-6 py-10 md:flex-row md:gap-12">
        <h2 id="press-title" className="shrink-0 text-xs font-semibold uppercase tracking-[0.16em] text-muted">
          As Featured In
        </h2>
        <RevealGroup as="ul" className="flex flex-1 flex-wrap items-center justify-center gap-x-10 gap-y-4 md:justify-between">
          {mentions.map((name, i) => (
            // Swap for <Image> logos (greyscale) once press mentions are confirmed.
            <RevealItem as="li" key={i}>
              <LogoPlaceholder label={name} />
            </RevealItem>
          ))}
        </RevealGroup>
      </Container>
    </section>
  )
}
