'use client'

import { AnimatePresence, motion, useReducedMotion, type Variants } from 'framer-motion'
import { ArrowRight } from 'lucide-react'
import Link from 'next/link'
import { useCallback, useEffect, useRef, useState } from 'react'

import { buttonClasses } from '@/components/ui/button'
import { IngredientArt, type IngredientKind } from '@/components/ui/ingredient-art'
import { Honeycomb } from '@/components/ui/patterns'
import { ProductArt, type ArtSpec } from '@/components/ui/product-art'
import { cn, formatINR } from '@/lib/utils/format'

/* ------------------------------------------------------------------ */
/* Data: one object per slide. Thumbnails are just an index selector.  */
/* ------------------------------------------------------------------ */

interface Slide {
  id: string
  eyebrow: string
  titleLine1: string
  titleLine2: string
  /** Replaces the first "O" of line 2 with an oil-drop glyph, e.g. in "Oil". */
  dropReplacesO: boolean
  /** Max 45 words. */
  description: string
  price: number
  size: string
  ctaLink: string
  /** Name shown in the thumbnail tooltip. */
  name: string
  product: ArtSpec
  /** Optional cut-out photo. When present it replaces the illustration. */
  heroImage?: { src: string; alt: string }
  floating: [Floating, Floating, Floating]
  accentColor: string
}

interface Floating {
  kind: IngredientKind
  color?: string
}

const slides: Slide[] = [
  {
    id: 'mustard',
    eyebrow: 'Our Signature Oil',
    titleLine1: 'Kachi Ghani',
    titleLine2: 'Mustard Oil',
    dropReplacesO: true,
    description:
      'Pressed slowly in a traditional kohlu from hand-picked mustard seeds. Sharp, pungent and full of the aroma that defines home cooking, from tadka to achaar.',
    price: 249,
    size: '1 L',
    ctaLink: '/products/kachi-ghani-mustard-oil-1l',
    name: 'Mustard Oil',
    product: { kind: 'bottle', fill: '#C98B1E', label: 'Mustard' },
    floating: [{ kind: 'flower' }, { kind: 'seeds', color: '#A8752A' }, { kind: 'leaf' }],
    accentColor: '#E8A317',
  },
  {
    id: 'ghee',
    eyebrow: 'Slow-Cooked, Small Batches',
    titleLine1: 'Pure Desi',
    titleLine2: 'Cow Ghee',
    dropReplacesO: false,
    description:
      'Slow-cooked from cultured butter until golden and grainy. A rich, nutty aroma for rotis, dal and sweets, made the way it was always made at home.',
    price: 399,
    size: '500 ml',
    ctaLink: '/products/pure-desi-ghee-500ml',
    name: 'Desi Ghee',
    product: { kind: 'ghee', fill: '#F2D88C', label: 'Desi Ghee' },
    floating: [{ kind: 'pot' }, { kind: 'drop', color: '#E9BE4A' }, { kind: 'ladle' }],
    accentColor: '#D9A441',
  },
  {
    id: 'groundnut',
    eyebrow: 'For Everyday Frying',
    titleLine1: 'Cold-Pressed',
    titleLine2: 'Groundnut Oil',
    dropReplacesO: true,
    description:
      'Light, nutty and well suited to everyday frying and sautéing. Pressed from bold groundnut kernels, with nothing added and nothing refined away.',
    price: 329,
    size: '1 L',
    ctaLink: '/products/cold-pressed-groundnut-oil-1l',
    name: 'Groundnut Oil',
    product: { kind: 'bottle', fill: '#D9B26A', label: 'Groundnut' },
    floating: [{ kind: 'peanut' }, { kind: 'peanut', color: '#C9A066' }, { kind: 'drop', color: '#E0BE6E' }],
    accentColor: '#C8956A',
  },
  {
    id: 'til',
    eyebrow: 'A Traditional Favourite',
    titleLine1: 'Kohlu-Pressed',
    titleLine2: 'Til Oil',
    dropReplacesO: false,
    description:
      'Pressed from sesame seeds for a deep, earthy flavour. Loved in South Indian cooking, in winter sweets, and as a traditional massage oil.',
    price: 449,
    size: '1 L',
    ctaLink: '/products/kohlu-pressed-til-oil-1l',
    name: 'Til Oil',
    product: { kind: 'bottle', fill: '#7A4A26', accent: '#8A5A00', label: 'Til' },
    floating: [{ kind: 'seeds', color: '#EDE3CF' }, { kind: 'drop', color: '#9A6A3A' }, { kind: 'leaf', color: '#6F8F4E' }],
    accentColor: '#D9663D',
  },
  {
    id: 'coconut',
    eyebrow: 'Kitchen & Care',
    titleLine1: 'Virgin',
    titleLine2: 'Coconut Oil',
    dropReplacesO: true,
    description:
      'Pressed from fresh coconut for a clean, mild aroma. Cook with it every day, or use it for hair and skin care.',
    price: 249,
    size: '500 ml',
    ctaLink: '/products/virgin-coconut-oil-500ml',
    name: 'Coconut Oil',
    product: { kind: 'bottle', fill: '#EFE8D6', accent: '#1F3D2B', label: 'Coconut' },
    floating: [{ kind: 'coconut' }, { kind: 'leaf', color: '#4F7A45' }, { kind: 'drop', color: '#E8E2CF' }],
    accentColor: '#8FB59A',
  },
]

const SLIDE_MS = 6000
/** EXIT (~350ms) plus ENTER (~700ms). */
const LOCK_MS = 1050
const ease = [0.22, 1, 0.36, 1] as const

/** Positions around the hero product, with the direction each piece drifts on exit. */
const floatingSlots = [
  { className: 'left-[2%] top-[14%] w-[20%]', out: [-1, -1], idle: 4.2 },
  { className: 'right-[0%] top-[6%] w-[17%]', out: [1, -1], idle: 5.4 },
  // Third piece is hidden on mobile, per spec.
  { className: 'bottom-[10%] left-[8%] hidden w-[15%] md:block', out: [-1, 1], idle: 4.8 },
]

/* Soft-edged organic shapes, used as CSS masks so the honeycomb is clipped too. */
const blobDesktop = svgUrl(
  `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100' preserveAspectRatio='none'><path d='M0 0 H74 C92 10 78 30 88 48 C98 66 80 84 90 100 H0 Z'/></svg>`,
)
const blobMobile = svgUrl(
  `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100' preserveAspectRatio='none'><path d='M0 0 H100 V78 C82 92 64 82 48 90 C30 99 14 88 0 94 Z'/></svg>`,
)

function svgUrl(svg: string) {
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`
}

/* ------------------------------------------------------------------ */

export function Hero() {
  const [[index, direction], setSlide] = useState<[number, 1 | -1]>([0, 1])
  const [locked, setLocked] = useState(false)
  const [hovered, setHovered] = useState(false)
  const [focusWithin, setFocusWithin] = useState(false)
  const [tabHidden, setTabHidden] = useState(false)
  const isMobile = useMediaQuery('(max-width: 767px)')
  const reduce = useReducedMotion() ?? false
  const tabsRef = useRef<HTMLDivElement>(null)

  const slide = slides[index]
  const k = isMobile ? 0.5 : 1
  const paused = hovered || focusWithin || tabHidden || reduce

  const goTo = useCallback(
    (next: number, dir?: 1 | -1) => {
      if (locked || next === index) return
      setLocked(true)
      setSlide([next, dir ?? (next > index ? 1 : -1)])
      setTimeout(() => setLocked(false), reduce ? 350 : LOCK_MS)
    },
    [index, locked, reduce],
  )
  const next = useCallback(() => goTo((index + 1) % slides.length, 1), [goTo, index])
  const prev = useCallback(() => goTo((index - 1 + slides.length) % slides.length, -1), [goTo, index])

  // Pause autoplay while the tab is hidden.
  useEffect(() => {
    const onVisibility = () => setTabHidden(document.visibilityState === 'hidden')
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [])

  // Keep the active thumbnail visible in the scrollable mobile row.
  useEffect(() => {
    const row = tabsRef.current
    const active = row?.querySelector<HTMLElement>(`[data-index="${index}"]`)
    if (row && active && row.scrollWidth > row.clientWidth) {
      row.scrollTo({ left: active.offsetLeft - row.clientWidth / 2 + active.clientWidth / 2, behavior: 'smooth' })
    }
  }, [index])

  function onTabKeyDown(e: React.KeyboardEvent) {
    const keys: Record<string, number> = {
      ArrowRight: (index + 1) % slides.length,
      ArrowLeft: (index - 1 + slides.length) % slides.length,
      Home: 0,
      End: slides.length - 1,
    }
    if (!(e.key in keys)) return
    e.preventDefault()
    const target = keys[e.key]
    goTo(target, e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : undefined)
    tabsRef.current?.querySelector<HTMLButtonElement>(`[data-index="${target}"]`)?.focus()
  }

  return (
    <motion.section
      aria-roledescription="carousel"
      aria-label="Featured products"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocusWithin(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) setFocusWithin(false)
      }}
      onPanEnd={(_, info) => {
        if (Math.abs(info.offset.x) > 60 && Math.abs(info.offset.x) > Math.abs(info.offset.y)) {
          if (info.offset.x < 0) next()
          else prev()
        }
      }}
      style={{ touchAction: 'pan-y' }}
      className="relative isolate overflow-hidden"
    >
      {/* Deep green organic shape: anchored left on desktop, a top band on mobile. */}
      <div
        aria-hidden
        className="absolute inset-x-0 top-0 -z-10 h-100 bg-forest mask-(--blob-m) mask-size-[100%_100%] md:inset-y-0 md:right-auto md:h-auto md:w-[54%] md:mask-(--blob-d)"
        style={{ '--blob-m': blobMobile, '--blob-d': blobDesktop } as React.CSSProperties}
      >
        {/* Honeycomb lines at about 6% visible opacity. */}
        <Honeycomb tone="white" className="opacity-35" />
      </div>

      <div className="mx-auto grid max-w-7xl items-center gap-6 px-6 pb-10 pt-6 md:min-h-160 md:grid-cols-[45%_55%] md:gap-0 md:pb-14 md:pt-10 lg:min-h-[min(760px,calc(100svh-150px))]">
        {/* ---------------- Text column ---------------- */}
        <div className="relative z-10 md:pr-8">
          <div id="hero-panel" role="tabpanel" aria-labelledby={`hero-tab-${index}`} aria-live="polite">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={slide.id} initial="enter" animate="center" exit="exit">
                <motion.p
                  variants={textVariants(0, 0, k, reduce)}
                  className="mb-4 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-honey-ink md:text-honey"
                >
                  <span aria-hidden className="h-px w-8 bg-current" />
                  {slide.eyebrow}
                </motion.p>

                <h1 className="font-display text-[2.6rem] font-medium leading-[1.02] tracking-tight text-forest sm:text-5xl md:text-white lg:text-[4.25rem]">
                  <span className="sr-only">
                    {slide.titleLine1} {slide.titleLine2}
                  </span>
                  <motion.span aria-hidden variants={textVariants(0, 0, k, reduce)} className="block">
                    {slide.titleLine1}
                  </motion.span>
                  <motion.span aria-hidden variants={textVariants(0.06, 0.04, k, reduce)} className="block text-honey-ink md:text-honey">
                    <TitleWithDrop text={slide.titleLine2} replace={slide.dropReplacesO} reduce={reduce} />
                  </motion.span>
                </h1>

                <motion.p
                  variants={textVariants(0.16, 0.08, k, reduce)}
                  className="mt-5 max-w-md text-base leading-relaxed text-muted md:text-lg md:text-white/80"
                >
                  {slide.description}
                </motion.p>

                <motion.div variants={textVariants(0.2, 0.08, k, reduce)} className="mt-8 flex flex-wrap items-center gap-4">
                  <Link href={slide.ctaLink} className={buttonClasses('primary', 'lg', 'group')}>
                    Shop Now — {formatINR(slide.price)}
                    <ArrowRight aria-hidden className="size-4 transition-transform group-hover:translate-x-1" />
                  </Link>
                  <span className="text-sm text-muted md:text-white/70">{slide.size} pack</span>
                </motion.div>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* ---------------- Thumbnails ---------------- */}
          <div
            ref={tabsRef}
            role="tablist"
            aria-label="Choose a product"
            onKeyDown={onTabKeyDown}
            className={cn(
              'no-scrollbar -mx-6 mt-10 flex gap-4 overflow-x-auto px-6 pb-4 pt-9 md:mx-0 md:overflow-visible md:px-0',
              locked && 'pointer-events-none',
            )}
          >
            {slides.map((s, i) => {
              const active = i === index
              return (
                <button
                  key={s.id}
                  id={`hero-tab-${i}`}
                  data-index={i}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-controls="hero-panel"
                  aria-label={s.name}
                  tabIndex={active ? 0 : -1}
                  onClick={() => goTo(i)}
                  style={{ '--accent': s.accentColor } as React.CSSProperties}
                  className="group relative shrink-0 cursor-pointer"
                >
                  {/* Tooltip after 300ms of hover. */}
                  <span
                    aria-hidden
                    className="pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md bg-charcoal px-2.5 py-1 text-xs font-medium text-white opacity-0 transition-opacity delay-0 duration-150 group-hover:opacity-100 group-hover:delay-300"
                  >
                    {s.name}
                  </span>
                  <span
                    className={cn(
                      'grid size-16 place-items-center overflow-hidden rounded-full border-[3px] bg-white p-1.5 shadow-card transition-[transform,border-color,opacity] duration-200',
                      active
                        ? 'scale-110 border-(--accent) opacity-100'
                        : 'border-white opacity-85 group-hover:scale-[1.08] group-hover:border-(--accent) group-hover:opacity-100',
                    )}
                  >
                    <ProductArt art={s.product} title="" />
                  </span>
                  {active ? (
                    <motion.span
                      layoutId="hero-thumb-bar"
                      transition={{ duration: reduce ? 0 : 0.25, ease: 'easeOut' }}
                      className="absolute -bottom-3.5 left-1/2 h-1 w-10 -translate-x-1/2 overflow-hidden rounded-full bg-forest/15 md:bg-white/25"
                    >
                      {/* Doubles as the autoplay progress bar. Its end advances the slide. */}
                      <span
                        key={`${index}-${reduce}`}
                        className="block h-full origin-left rounded-full bg-honey"
                        style={
                          reduce
                            ? { transform: 'scaleX(1)' }
                            : {
                                animation: `hero-progress ${SLIDE_MS}ms linear forwards`,
                                animationPlayState: paused ? 'paused' : 'running',
                              }
                        }
                        onAnimationEnd={next}
                      />
                    </motion.span>
                  ) : null}
                </button>
              )
            })}
          </div>
        </div>

        {/* ---------------- Visual column ---------------- */}
        <div className="relative order-first mx-auto aspect-square w-full max-w-[320px] md:order-0 md:max-w-150">
          {/* Accent shape behind the product, recoloured per slide. */}
          <motion.div
            aria-hidden
            className="absolute bottom-[6%] right-[4%] -z-10 aspect-square w-[62%] rounded-[58%_42%_52%_48%/48%_56%_44%_52%]"
            initial={false}
            animate={{ backgroundColor: `${slide.accentColor}59` }}
            transition={{ duration: reduce ? 0.3 : 0.6, ease: 'easeInOut' }}
          />

          <AnimatePresence mode="wait" initial={false} custom={{ direction, k, reduce }}>
            <motion.div key={slide.id} className="absolute inset-0" initial="enter" animate="center" exit="exit">
              {/* Hero product, slightly right of centre. */}
              <motion.div
                custom={{ direction, k, reduce }}
                variants={heroVariants}
                className="absolute left-[22%] top-[6%] w-[64%]"
              >
                <motion.div
                  animate={reduce ? undefined : { y: [0, -5, 0, 5, 0] }}
                  transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
                  className="relative aspect-square drop-shadow-[0_28px_30px_rgb(31_61_43/0.25)]"
                >
                  {slide.heroImage ? (
                    // eslint-disable-next-line @next/next/no-img-element -- cut-out PNGs are preloaded below
                    <img src={slide.heroImage.src} alt={slide.heroImage.alt} className="h-full w-full object-contain" />
                  ) : (
                    <ProductArt art={slide.product} title={`${slide.name}, ${slide.size}`} />
                  )}
                </motion.div>
              </motion.div>

              {/* Floating ingredients. */}
              {slide.floating.map((f, i) => {
                const slot = floatingSlots[i]
                return (
                  // Explicit initial/animate/exit instead of variants: AnimatePresence replaces
                  // `custom` on exiting children, so per-item values must not come from it.
                  <motion.div
                    key={i}
                    initial={reduce ? { opacity: 0 } : { scale: 0.6, opacity: 0 }}
                    animate={
                      reduce
                        ? { opacity: 1, transition: { duration: 0.3 } }
                        : { scale: 1, opacity: 1, x: 0, y: 0, transition: { duration: 0.4, ease, delay: 0.2 + i * 0.09 } }
                    }
                    exit={
                      reduce
                        ? { opacity: 0, transition: { duration: 0.3 } }
                        : {
                            x: slot.out[0] * 30 * k,
                            y: slot.out[1] * 30 * k,
                            scale: 0.7,
                            opacity: 0,
                            transition: { duration: 0.25, ease: 'easeIn', delay: i * 0.05 },
                          }
                    }
                    className={cn('absolute aspect-square', slot.className)}
                  >
                    <motion.div
                      className="h-full w-full"
                      animate={reduce ? undefined : { y: [0, -8, 0, 8, 0], rotate: [0, 3, 0, -3, 0] }}
                      transition={{ duration: slot.idle, repeat: Infinity, ease: 'easeInOut', delay: i * 0.4 }}
                    >
                      <IngredientArt kind={f.kind} color={f.color} />
                    </motion.div>
                  </motion.div>
                )
              })}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      <Preload slides={slides} />
    </motion.section>
  )
}

/* ------------------------------------------------------------------ */
/* Animation timelines                                                 */
/* ------------------------------------------------------------------ */

/** Text lines: exit left (250ms, ease-in), enter from the left (400ms). */
function textVariants(enterDelay: number, exitDelay: number, k: number, reduce: boolean): Variants {
  if (reduce) {
    return {
      enter: { opacity: 0 },
      center: { opacity: 1, transition: { duration: 0.3 } },
      exit: { opacity: 0, transition: { duration: 0.3 } },
    }
  }
  return {
    enter: { x: -40 * k, opacity: 0 },
    center: { x: 0, opacity: 1, transition: { duration: 0.4, ease, delay: enterDelay } },
    exit: { x: -40 * k, opacity: 0, transition: { duration: 0.25, ease: 'easeIn', delay: exitDelay } },
  }
}

interface HeroCustom {
  direction: 1 | -1
  k: number
  reduce: boolean
}

const heroVariants: Variants = {
  enter: ({ direction, k, reduce }: HeroCustom) =>
    reduce ? { opacity: 0 } : { x: 140 * direction * k, y: 0, rotate: 15, scale: 0.85, opacity: 0 },
  center: ({ reduce }: HeroCustom) =>
    reduce
      ? { opacity: 1, transition: { duration: 0.3 } }
      : {
          x: 0,
          y: 0,
          scale: 1,
          opacity: 1,
          // Small overshoot: passes -2deg, then settles.
          rotate: [15, -2, 0],
          transition: { duration: 0.55, ease, rotate: { duration: 0.55, times: [0, 0.78, 1] } },
        },
  exit: ({ direction, k, reduce }: HeroCustom) =>
    reduce
      ? { opacity: 0, transition: { duration: 0.3 } }
      : {
          x: 80 * direction * k,
          y: 40 * k,
          rotate: -10,
          scale: 0.85,
          opacity: 0,
          transition: { duration: 0.35, ease: 'easeIn' },
        },
}

/* ------------------------------------------------------------------ */
/* Pieces                                                              */
/* ------------------------------------------------------------------ */

/** Renders line 2, swapping its first "O" for an oil drop that pops in last. */
function TitleWithDrop({ text, replace, reduce }: { text: string; replace: boolean; reduce: boolean }) {
  const at = replace ? text.indexOf('O') : -1
  if (at < 0) return <>{text}</>
  return (
    <>
      {text.slice(0, at)}
      <motion.svg
        viewBox="0 0 40 56"
        className="mx-[0.02em] inline-block h-[0.78em] w-[0.58em] align-[-0.04em]"
        initial={reduce ? { opacity: 0 } : { scale: 0, opacity: 0 }}
        animate={reduce ? { opacity: 1 } : { scale: [0, 1.1, 1], opacity: 1 }}
        transition={{ duration: 0.45, delay: reduce ? 0 : 0.45, times: [0, 0.7, 1] }}
      >
        <path d="M20 2 C20 2 2 26 2 38 a18 18 0 0 0 36 0 C38 26 20 2 20 2 Z" fill="#E8A317" />
        <path d="M11 37 q0 -7 5 -12" stroke="#FFFFFF" strokeOpacity="0.6" strokeWidth="3.5" strokeLinecap="round" fill="none" />
      </motion.svg>
      {text.slice(at + 1)}
    </>
  )
}

/** Preloads any cut-out photos on mount so transitions never flash. */
function Preload({ slides }: { slides: Slide[] }) {
  useEffect(() => {
    for (const s of slides) {
      if (s.heroImage) {
        const img = new Image()
        img.src = s.heroImage.src
      }
    }
  }, [slides])
  return null
}

function useMediaQuery(query: string) {
  const [matches, setMatches] = useState(false)
  useEffect(() => {
    const mql = window.matchMedia(query)
    const update = () => setMatches(mql.matches)
    update()
    mql.addEventListener('change', update)
    return () => mql.removeEventListener('change', update)
  }, [query])
  return matches
}
