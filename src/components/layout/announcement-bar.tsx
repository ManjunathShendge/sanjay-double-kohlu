// The first message is editable in Sanity (Site settings > Announcement bar).
// The fallback makes no offer or delivery promise the store has not confirmed.
export function AnnouncementBar({ announcement }: { announcement: string | null }) {
  const items = [announcement ?? 'Kachi ghani, kohlu-pressed', 'Secure payments by Razorpay']
  return (
    <div className="bg-navy-ink text-white/85">
      <ul className="mx-auto flex h-9 max-w-340 items-center justify-center gap-8 px-5 text-micro font-medium uppercase tracking-[0.14em] sm:tracking-[0.28em]">
        {items.map((text, i) => (
          <li key={text} className={i === 0 ? 'flex min-w-0 items-center gap-8' : 'hidden items-center gap-8 md:flex'}>
            {i > 0 ? <span aria-hidden className="size-1 rotate-45 bg-gold" /> : null}
            <span className="truncate">{text}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
