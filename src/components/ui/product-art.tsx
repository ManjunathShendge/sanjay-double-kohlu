import { cn } from '@/lib/utils/format'

/**
 * Flat illustrations of the product range, used until real product photography
 * is uploaded to Sanity. Pure SVG, so it renders on the server with no requests.
 */
export type ArtKind = 'jar' | 'ghee' | 'bottle' | 'pouch' | 'box' | 'tin'

export interface ArtSpec {
  kind: ArtKind
  /** Contents colour: honey, ghee, oil or spice. */
  fill: string
  /** Lid, cap or ribbon colour. */
  accent?: string
  /** Short name printed on the label. */
  label: string
  /** Adds pollen granules or spice specks. */
  texture?: 'granules' | 'specks'
}

const LABEL = '#FBF7F0'
const INK = '#1F3D2B'

export function ProductArt({
  art,
  title,
  className,
}: {
  art: ArtSpec
  /**
   * Accessible description, e.g. "Jar of Kashmiri Acacia Honey".
   * Pass an empty string when nearby text already names the product: the art is then hidden from screen readers.
   */
  title: string
  className?: string
}) {
  const a11y = title ? { role: 'img', 'aria-label': title } : { 'aria-hidden': true as const }
  return (
    <svg viewBox="0 0 240 240" {...a11y} className={cn('h-full w-full', className)}>
      <ellipse cx="120" cy="214" rx="66" ry="9" fill={INK} opacity="0.1" />
      {art.kind === 'jar' && <Jar art={art} />}
      {art.kind === 'ghee' && <GheeJar art={art} />}
      {art.kind === 'bottle' && <Bottle art={art} />}
      {art.kind === 'pouch' && <Pouch art={art} />}
      {art.kind === 'box' && <GiftBox art={art} />}
      {art.kind === 'tin' && <Tin art={art} />}
    </svg>
  )
}

function Label({ x, y, w, h, text }: { x: number; y: number; w: number; h: number; text: string }) {
  const cx = x + w / 2
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx="6" fill={LABEL} />
      <text
        x={cx}
        y={y + 15}
        textAnchor="middle"
        fontFamily="var(--font-dm-sans), sans-serif"
        fontSize="7"
        letterSpacing="1.6"
        fill={INK}
        opacity="0.7"
      >
        DOUBLE KOHLU
      </text>
      <text
        x={cx}
        y={y + h / 2 + 9}
        textAnchor="middle"
        fontFamily="var(--font-fraunces), Georgia, serif"
        fontSize={text.length > 9 ? 12 : 15}
        fontWeight="500"
        fill={INK}
      >
        {text}
      </text>
      <line x1={cx - 14} x2={cx + 14} y1={y + h - 10} y2={y + h - 10} stroke="#E8A317" strokeWidth="2" strokeLinecap="round" />
    </g>
  )
}

function Texture({ type, x, y, w, h }: { type?: ArtSpec['texture']; x: number; y: number; w: number; h: number }) {
  if (!type) return null
  const dots = Array.from({ length: 34 }, (_, i) => {
    // Deterministic scatter so server and client render identically.
    const px = x + 6 + ((i * 37) % (w - 12))
    const py = y + 6 + ((i * 53) % (h - 12))
    return <circle key={i} cx={px} cy={py} r={type === 'granules' ? 3 : 1.4} fill="#FFFFFF" opacity={type === 'granules' ? 0.28 : 0.35} />
  })
  return <g>{dots}</g>
}

function Jar({ art }: { art: ArtSpec }) {
  return (
    <g>
      <rect x="66" y="78" width="108" height="132" rx="20" fill={art.fill} />
      <Texture type={art.texture} x={66} y={78} w={108} h={132} />
      <rect x="76" y="90" width="10" height="104" rx="5" fill="#FFFFFF" opacity="0.28" />
      <rect x="60" y="52" width="120" height="32" rx="8" fill={art.accent ?? INK} />
      {[64, 72].map((y) => (
        <line key={y} x1="66" x2="174" y1={y} y2={y} stroke="#FFFFFF" strokeOpacity="0.14" strokeWidth="2" />
      ))}
      <path d="M150 84 q4 12 0 18 q-4 -6 0 -18" fill={art.fill} />
      <Label x={80} y={122} w={80} h={62} text={art.label} />
    </g>
  )
}

function GheeJar({ art }: { art: ArtSpec }) {
  return (
    <g>
      <rect x="54" y="98" width="132" height="112" rx="24" fill={art.fill} />
      <rect x="64" y="110" width="10" height="84" rx="5" fill="#FFFFFF" opacity="0.32" />
      <rect x="48" y="74" width="144" height="30" rx="9" fill={art.accent ?? '#C9962B'} />
      <line x1="56" x2="184" y1="88" y2="88" stroke="#FFFFFF" strokeOpacity="0.18" strokeWidth="2" />
      <Label x={78} y={126} w={84} h={60} text={art.label} />
    </g>
  )
}

function Bottle({ art }: { art: ArtSpec }) {
  return (
    <g>
      <rect x="100" y="34" width="40" height="22" rx="4" fill={art.accent ?? INK} />
      <path
        d="M104 56 h32 v18 q0 10 12 22 q14 14 14 32 v66 q0 16 -16 16 h-52 q-16 0 -16 -16 v-66 q0 -18 14 -32 q12 -12 12 -22 z"
        fill={art.fill}
      />
      <Texture type={art.texture} x={86} y={120} w={68} h={80} />
      <rect x="90" y="120" width="8" height="74" rx="4" fill="#FFFFFF" opacity="0.25" />
      <Label x={86} y={134} w={68} h={56} text={art.label} />
    </g>
  )
}

function Pouch({ art }: { art: ArtSpec }) {
  return (
    <g>
      <path d="M62 52 h116 l8 150 q0 8 -8 8 h-116 q-8 0 -8 -8 z" fill="#C9A97C" />
      <path d="M62 52 h116 v10 h-116 z" fill="#B89566" />
      <line x1="66" x2="174" y1="72" y2="72" stroke="#A9865A" strokeWidth="2" strokeDasharray="4 4" />
      <ellipse cx="120" cy="170" rx="34" ry="22" fill={art.fill} />
      <Texture type={art.texture ?? 'specks'} x={88} y={150} w={64} h={40} />
      <Label x={80} y={88} w={80} h={56} text={art.label} />
    </g>
  )
}

function GiftBox({ art }: { art: ArtSpec }) {
  const ribbon = art.accent ?? '#E8A317'
  return (
    <g>
      <rect x="46" y="98" width="148" height="112" rx="10" fill={art.fill} />
      <rect x="38" y="80" width="164" height="30" rx="8" fill={art.fill} />
      <rect x="38" y="104" width="164" height="6" fill="#000000" opacity="0.12" />
      <rect x="111" y="80" width="18" height="130" fill={ribbon} />
      <path d="M120 80 q-34 -34 -40 -10 q-4 16 40 10" fill="none" stroke={ribbon} strokeWidth="9" strokeLinejoin="round" />
      <path d="M120 80 q34 -34 40 -10 q4 16 -40 10" fill="none" stroke={ribbon} strokeWidth="9" strokeLinejoin="round" />
      <rect x="62" y="140" width="40" height="44" rx="5" fill={LABEL} />
      <text x="82" y="167" textAnchor="middle" fontFamily="var(--font-fraunces), Georgia, serif" fontSize="12" fill={INK}>
        {art.label.slice(0, 6)}
      </text>
    </g>
  )
}

/** Square oil tin with a handle and pouring cap, for 5 L and 15 L packs. */
function Tin({ art }: { art: ArtSpec }) {
  const metal = art.accent ?? '#C9CDD2'
  return (
    <g>
      <path d="M96 40 q24 -16 48 0" fill="none" stroke={metal} strokeWidth="6" strokeLinecap="round" />
      <rect x="58" y="52" width="124" height="158" rx="10" fill={metal} />
      <rect x="58" y="52" width="124" height="14" rx="6" fill="#000000" opacity="0.1" />
      <rect x="150" y="38" width="18" height="18" rx="3" fill={INK} />
      <rect x="66" y="78" width="108" height="116" rx="6" fill={art.fill} />
      <rect x="72" y="84" width="8" height="104" rx="4" fill="#FFFFFF" opacity="0.25" />
      <Label x={82} y={104} w={76} h={62} text={art.label} />
    </g>
  )
}
