import { cn } from '@/lib/utils/format'

/**
 * Small ingredient illustrations that float around the hero product.
 * Decorative only, so always hidden from screen readers.
 */
export type IngredientKind = 'flower' | 'seeds' | 'leaf' | 'drop' | 'peanut' | 'coconut' | 'pot' | 'ladle'

export function IngredientArt({
  kind,
  color,
  className,
}: {
  kind: IngredientKind
  /** Main colour, e.g. seed or oil colour. */
  color?: string
  className?: string
}) {
  return (
    <svg viewBox="0 0 120 120" aria-hidden className={cn('h-full w-full drop-shadow-[0_10px_14px_rgb(31_61_43/0.18)]', className)}>
      {kind === 'flower' && <Flower color={color ?? '#F2C230'} />}
      {kind === 'seeds' && <Seeds color={color ?? '#A8752A'} />}
      {kind === 'leaf' && <Leaf color={color ?? '#5E8A4E'} />}
      {kind === 'drop' && <Drop color={color ?? '#E3A02A'} />}
      {kind === 'peanut' && <Peanut color={color ?? '#D6B07A'} />}
      {kind === 'coconut' && <Coconut />}
      {kind === 'pot' && <Pot color={color ?? '#B5502A'} />}
      {kind === 'ladle' && <Ladle color={color ?? '#8A5A00'} />}
    </svg>
  )
}

function Flower({ color }: { color: string }) {
  // Four-petal mustard flower.
  return (
    <g transform="translate(60 60)">
      {[0, 90, 180, 270].map((r) => (
        <ellipse key={r} cx="0" cy="-24" rx="15" ry="22" fill={color} transform={`rotate(${r + 45})`} />
      ))}
      <circle r="11" fill="#C98B1E" />
      <circle r="5" fill="#8A5A00" />
    </g>
  )
}

function Seeds({ color }: { color: string }) {
  const points = [
    [42, 50], [58, 44], [74, 52], [50, 64], [66, 66], [82, 66], [38, 70], [58, 80], [74, 80], [46, 86], [64, 94], [30, 58],
  ]
  return (
    <g>
      {points.map(([x, y], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r={7} fill={color} />
          <circle cx={x - 2} cy={y - 2} r={2} fill="#FFFFFF" opacity="0.35" />
        </g>
      ))}
    </g>
  )
}

function Leaf({ color }: { color: string }) {
  return (
    <g transform="rotate(-30 60 60)">
      <path d="M60 12 C92 34 92 80 60 108 C28 80 28 34 60 12 Z" fill={color} />
      <path d="M60 20 V102" stroke="#FFFFFF" strokeOpacity="0.4" strokeWidth="2.5" strokeLinecap="round" />
      {[40, 56, 72].map((y) => (
        <path key={y} d={`M60 ${y + 10} L44 ${y} M60 ${y + 10} L76 ${y}`} stroke="#FFFFFF" strokeOpacity="0.3" strokeWidth="2" strokeLinecap="round" />
      ))}
    </g>
  )
}

function Drop({ color }: { color: string }) {
  return (
    <g>
      <path d="M60 12 C60 12 26 54 26 76 a34 34 0 0 0 68 0 C94 54 60 12 60 12 Z" fill={color} />
      <path d="M44 70 q0 -12 8 -22" stroke="#FFFFFF" strokeOpacity="0.55" strokeWidth="6" strokeLinecap="round" fill="none" />
    </g>
  )
}

function Peanut({ color }: { color: string }) {
  return (
    <g transform="rotate(-25 60 60)">
      <path
        d="M60 14 c20 0 26 18 20 32 c-4 8 -4 12 0 20 c8 16 0 40 -20 40 s-28 -24 -20 -40 c4 -8 4 -12 0 -20 c-6 -14 0 -32 20 -32 z"
        fill={color}
      />
      {[30, 44, 74, 88].map((y) => (
        <path key={y} d={`M46 ${y} q14 6 28 0`} stroke="#000000" strokeOpacity="0.12" strokeWidth="2" fill="none" />
      ))}
    </g>
  )
}

function Coconut() {
  return (
    <g>
      <circle cx="60" cy="64" r="44" fill="#6B4A2E" />
      <circle cx="60" cy="64" r="34" fill="#FBF7F0" />
      <circle cx="60" cy="64" r="34" fill="none" stroke="#EDE3CF" strokeWidth="4" />
    </g>
  )
}

function Pot({ color }: { color: string }) {
  // Clay matka, as used for setting butter before it becomes ghee.
  return (
    <g>
      <ellipse cx="60" cy="30" rx="22" ry="6" fill="#7A3A1F" />
      <path d="M40 30 h40 q4 10 -2 14 q26 12 26 34 q0 30 -44 30 t-44 -30 q0 -22 26 -34 q-6 -4 -2 -14 z" fill={color} />
      <path d="M26 72 q34 10 68 0" stroke="#FFFFFF" strokeOpacity="0.35" strokeWidth="3" fill="none" />
      <path d="M30 84 q30 8 60 0" stroke="#FFFFFF" strokeOpacity="0.25" strokeWidth="3" fill="none" />
    </g>
  )
}

function Ladle({ color }: { color: string }) {
  return (
    <g transform="rotate(35 60 60)">
      <rect x="55" y="6" width="10" height="66" rx="5" fill={color} />
      <path d="M32 72 h56 a28 26 0 0 1 -56 0 z" fill={color} />
      <path d="M38 76 h44 a22 18 0 0 1 -44 0 z" fill="#E3B23C" />
    </g>
  )
}
