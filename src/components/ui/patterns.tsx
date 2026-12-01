import { cn } from '@/lib/utils/format'

// Decorative textures. Both are aria-hidden: they carry no information.

function hexTile(stroke: string, opacity: number) {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='56' height='97' viewBox='0 0 56 97'><path d='M28 1 L55 16.5 L55 47.5 L28 63 L1 47.5 L1 16.5 Z M28 63 L28 97' fill='none' stroke='${stroke}' stroke-opacity='${opacity}' stroke-width='1.2'/></svg>`
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`
}

/** Faint honeycomb lines, used sparingly behind hero and promo art. */
export function Honeycomb({
  className,
  tone = 'amber',
}: {
  className?: string
  tone?: 'amber' | 'white' | 'green'
}) {
  const stroke = tone === 'white' ? '#FFFFFF' : tone === 'green' ? '#1F3D2B' : '#C98B1E'
  const opacity = tone === 'white' ? 0.18 : 0.22
  return (
    <div
      aria-hidden
      className={cn('pointer-events-none absolute inset-0', className)}
      style={{ backgroundImage: hexTile(stroke, opacity), backgroundSize: '56px 97px' }}
    />
  )
}

/**
 * Mustard fields in bloom, used until farm photography is supplied.
 * An empty title marks it as decorative.
 */
export function MustardFields({ title, className }: { title: string; className?: string }) {
  // Deterministic flower specks so server and client render identically.
  const specks = Array.from({ length: 70 }, (_, i) => [(i * 97) % 640, 330 + ((i * 53) % 190)])
  return (
    <svg
      viewBox="0 0 640 520"
      preserveAspectRatio="xMidYMid slice"
      {...(title ? { role: 'img', 'aria-label': title } : { 'aria-hidden': true as const })}
      className={cn('h-full w-full', className)}
    >
      <rect width="640" height="520" fill="#F6EBD3" />
      <circle cx="470" cy="140" r="62" fill="#E8A317" opacity="0.85" />
      <path d="M0 250 Q120 200 240 236 T480 222 T640 232 V520 H0 Z" fill="#9DB59F" />
      <path d="M0 286 Q160 250 320 280 T640 270 V520 H0 Z" fill="#5E8A4E" />
      {[60, 98, 540, 578].map((x, i) => (
        <g key={x}>
          <rect x={x + 9} y={262 - (i % 2) * 6} width="4" height="22" fill="#2F4A2A" />
          <circle cx={x + 11} cy={252 - (i % 2) * 6} r="16" fill="#2F5A3A" />
        </g>
      ))}
      <path d="M0 318 Q160 300 320 316 T640 308 V520 H0 Z" fill="#E9C232" />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <path
          key={i}
          d={`M${-40 + i * 130} 520 Q${60 + i * 110} 400 ${280 + i * 40} 318`}
          stroke="#C99A1A"
          strokeOpacity="0.45"
          strokeWidth="3"
          fill="none"
        />
      ))}
      <path d="M0 430 Q160 400 320 424 T640 416 V520 H0 Z" fill="#F2CF45" />
      {specks.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={i % 3 === 0 ? 3.5 : 2.2} fill="#FFF3B0" opacity="0.8" />
      ))}
    </svg>
  )
}
