import { cn } from '@/lib/utils/format'

/** Letter-spacing breaks the joined headline of Devanagari, so Hindi text is set without it. */
const isHindi = (text: string) => /[ऀ-ॿ]/.test(text)

// The first message is editable in Sanity (Site settings > Announcement bar); the second
// is its English translation, so change both together.
// The fallback makes no offer or delivery promise the store has not confirmed.
export function AnnouncementBar({ announcement }: { announcement: string | null }) {
  const items = [announcement ?? 'शुद्ध तेल और देसी घी', 'Pure Oils & Desi Ghee']
  return (
    <div className="bg-navy-ink text-white/85">
      <ul className="mx-auto flex h-9 max-w-340 items-center justify-center gap-8 px-5 text-micro font-medium uppercase tracking-[0.14em] sm:tracking-[0.28em]">
        {items.map((text, i) => (
          <li key={text} className={i === 0 ? 'flex min-w-0 items-center gap-8' : 'hidden items-center gap-8 md:flex'}>
            {i > 0 ? <span aria-hidden className="size-1 rotate-45 bg-gold" /> : null}
            <span lang={isHindi(text) ? 'hi' : undefined} className={cn('truncate', isHindi(text) && 'text-sm tracking-normal sm:tracking-normal')}>
              {text}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
