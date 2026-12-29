'use client'

import { AnimatePresence, motion, useReducedMotion, type Variants } from 'framer-motion'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { useCallback, useEffect, useRef, useState } from 'react'

import { buttonClasses } from '@/components/ui/button'
import { luxeEase } from '@/components/ui/reveal'
import { cn, formatINR } from '@/lib/utils/format'

import { Seal } from './seal'

/* ------------------------------------------------------------------ */
/* Data: one object per slide.                                         */
/* ------------------------------------------------------------------ */

interface Slide {
  id: string
  eyebrow: string
  titleLine1: string
  /** Set in gold italic. */
  titleLine2: string
  /** Max 45 words. */
  description: string
  price: number
  size: string
  ctaLink: string
  /** Name shown on the slide tab. */
  name: string
  image: { src: string; alt: string }
  /** CSS object-position, so the subject stays clear of the text column. */
  focus: string
}

const slides: Slide[] = [
  {
    id: 'mustard',
    eyebrow: 'Our Signature Oil',
    titleLine1: 'Kachi Ghani',
    titleLine2: 'Mustard Oil',
    description:
      'Pressed slowly in a traditional kohlu from hand-picked mustard seeds. Sharp, pungent and full of the aroma that defines home cooking, from tadka to achaar.',
    price: 249,
    size: '1 L',
    ctaLink: '/products/kachi-ghani-mustard-oil-1l',
    name: 'Mustard Oil',
    image: { src: '/images/hero-oil-jar.jpg', alt: 'Glass jar of golden mustard oil' },
    focus: '50% 50%',
  },
  {
    id: 'ghee',
    eyebrow: 'Slow-Cooked, Small Batches',
    titleLine1: 'Pure Desi',
    titleLine2: 'Cow Ghee',
    description:
      'Slow-cooked from cultured butter until golden and grainy. A rich, nutty aroma for rotis, dal and sweets, made the way it was always made at home.',
    price: 399,
    size: '500 ml',
    ctaLink: '/products/pure-desi-ghee-500ml',
    name: 'Desi Ghee',
    image: { src: '/images/ghee-jar.jpg', alt: 'Jar of grainy, golden desi ghee' },
    focus: '50% 35%',
  },
  {
    id: 'groundnut',
    eyebrow: 'For Everyday Frying',
    titleLine1: 'Cold-Pressed',
    titleLine2: 'Groundnut Oil',
    description:
      'Light, nutty and well suited to everyday frying and sautéing. Pressed from bold groundnut kernels, with nothing added and nothing refined away.',
    price: 329,
    size: '1 L',
    ctaLink: '/products/cold-pressed-groundnut-oil-1l',
    name: 'Groundnut Oil',
    image: { src: '/images/hero-groundnut.jpg', alt: 'Groundnuts on a dark table' },
    focus: '50% 70%',
  },
  {
    id: 'til',
    eyebrow: 'A Traditional Favourite',
    titleLine1: 'Kohlu-Pressed',
    titleLine2: 'Til Oil',
    description:
      'Pressed from sesame seeds for a deep, earthy flavour. Loved in South Indian cooking, in winter sweets, and as a traditional massage oil.',
    price: 449,
    size: '1 L',
    ctaLink: '/products/kohlu-pressed-til-oil-1l',
    name: 'Til Oil',
    image: { src: '/images/hero-sesame.jpg', alt: 'Sesame seeds' },
    focus: '30% 40%',
  },
  {
    id: 'coconut',
    eyebrow: 'Kitchen & Care',
    titleLine1: 'Virgin',
    titleLine2: 'Coconut Oil',
    description:
      'Pressed from fresh coconut for a clean, mild aroma. Cook with it every day, or use it for hair and skin care.',
    price: 249,
    size: '500 ml',
    ctaLink: '/products/virgin-coconut-oil-500ml',
    name: 'Coconut Oil',
    image: { src: '/images/hero-coconut.jpg', alt: 'Fresh coconut halves on a dark table' },
    focus: '45% 50%',
  },
]

const SEAL_TEXT = 'FREE HOME DELIVERY IN DELHI NCR • '

const SLIDE_MS = 7000
/** Long enough for the outgoing text to clear before the next arrives. */
const LOCK_MS = 1200

/* ------------------------------------------------------------------ */

export function Hero({ productSlugs = [] }: { productSlugs?: string[] }) {
  const [index, setIndex] = useState(0)
  const [locked, setLocked] = useState(false)
  const [hovered, setHovered] = useState(false)
  const [focusWithin, setFocusWithin] = useState(false)
  const [tabHidden, setTabHidden] = useState(false)
  const reduce = useReducedMotion() ?? false
  const tabsRef = useRef<HTMLDivElement>(null)

  const slide = slides[index]
  const paused = hovered || focusWithin || tabHidden || reduce

  const goTo = useCallback(
    (next: number) => {
      if (locked || next === index) return
      setLocked(true)
      setIndex(next)
      setTimeout(() => setLocked(false), reduce ? 350 : LOCK_MS)
    },
    [index, locked, reduce],
  )
  const next = useCallback(() => goTo((index + 1) % slides.length), [goTo, index])
  const prev = useCallback(() => goTo((index - 1 + slides.length) % slides.length), [goTo, index])

  // Pause autoplay while the tab is hidden.
  useEffect(() => {
    const onVisibility = () => setTabHidden(document.visibilityState === 'hidden')
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [])

  // Keep the active tab visible in the scrollable mobile row.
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
    goTo(target)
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
      className="grain relative isolate flex min-h-[min(max(40rem,calc(100svh-7rem)),56rem)] flex-col overflow-hidden bg-navy-ink text-white"
    >
      {/* ---------------- Photography: crossfade with a slow Ken Burns push ----------------
          Every slide stays mounted, so all photos load up front and crossfades never flash. */}
      {slides.map((s, i) => {
        const active = i === index
        return (
          <motion.div
            key={s.id}
            aria-hidden
            className="absolute inset-0 -z-20"
            initial={false}
            animate={{ opacity: active ? 1 : 0 }}
            transition={{ duration: reduce ? 0.3 : 1.4, ease: 'easeInOut' }}
          >
            <motion.div
              // Remounting on activation restarts the push-in from full zoom.
              key={active ? `${s.id}-on` : `${s.id}-off`}
              className="absolute inset-0"
              initial={reduce || !active ? false : { scale: 1.14 }}
              animate={reduce || !active ? undefined : { scale: 1 }}
              transition={{ duration: SLIDE_MS / 1000 + 2, ease: 'linear' }}
            >
              <Image
                src={s.image.src}
                alt=""
                fill
                sizes="100vw"
                preload={i === 0}
                className="object-cover"
                style={{ objectPosition: s.focus }}
              />
            </motion.div>
          </motion.div>
        )
      })}

      {/* Navy wash: deep on the text side, clear over the subject. */}
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-linear-to-t from-navy-ink via-navy-ink/55 to-navy-ink/30 md:bg-linear-to-r md:from-navy-ink/95 md:via-navy-ink/60 md:to-navy-ink/5"
      />
      <div aria-hidden className="absolute inset-x-0 bottom-0 -z-10 h-56 bg-linear-to-t from-navy-ink/90 to-transparent" />

      {/* ---------------- Copy ---------------- */}
      <div className="mx-auto flex w-full max-w-340 flex-1 items-start justify-between gap-12 px-6 pb-10 pt-2.5 md:items-center md:pb-16 md:pt-20 lg:px-10">
        <div className="max-w-2xl">
          {/* The store's promise. It stays put while the slides change around it. */}
          <motion.div
            initial={reduce ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, ease: luxeEase }}
            className="mb-10 md:mb-12"
          >
            {/* Three stacked lines on phones and tablets; one line on desktop, where the copy has room. */}
            <p className="inline-flex items-center gap-4 rounded-3xl border border-gold/60 bg-navy-ink/55 py-3.5 pl-5 pr-7 uppercase text-white shadow-[0_10px_30px_-12px_rgb(201_162_74/0.55)] backdrop-blur-md lg:whitespace-nowrap lg:rounded-full lg:py-3">
              <span aria-hidden className="relative flex size-2.5 shrink-0">
                <span className="absolute inline-flex size-full rounded-full bg-yellow-light opacity-75 motion-safe:animate-ping" />
                <span className="relative inline-flex size-2.5 rounded-full bg-yellow" />
              </span>
              <span className="flex flex-col gap-1 lg:flex-row lg:items-baseline lg:gap-3">
                <span className="text-base font-semibold tracking-[0.2em] sm:text-lg lg:text-base lg:tracking-[0.16em]">Sanjay Kohlu Wale</span>
                <span className="text-xs font-medium tracking-[0.22em] text-white/90 sm:text-sm lg:text-[0.8125rem] lg:tracking-[0.16em] xl:text-sm">India Private Limited</span>
                <span aria-hidden className="hidden text-gold-light lg:inline">-</span>
                <span className="text-xs font-medium tracking-[0.22em] text-white/90 sm:text-sm lg:text-[0.8125rem] lg:tracking-[0.16em] xl:text-sm">
                  Delhi <span className="text-gold-light">-</span> Est. Since 1970
                </span>
              </span>
            </p>
            <div className="mt-4 flex flex-col items-start gap-5 pl-1">
              <p className="text-[0.95rem] font-light leading-relaxed text-white/85 md:text-base">
                We serve live pure oils &amp; desi ghee
              </p>
              {/* Delivery seal for phones and tablets; desktop shows the larger one beside the copy. */}
              <div className="shrink-0 rounded-full bg-navy-ink/55 backdrop-blur-sm lg:hidden">
                {/* Phones: 120px, with larger, bolder ring text so it stays readable. */}
                <Seal
                  text={SEAL_TEXT}
                  fit
                  className="size-30 md:size-24"
                  textClassName="max-md:text-[13.5px] max-md:font-semibold max-md:tracking-[0.22em]"
                />
                <p className="sr-only">Free home delivery in Delhi NCR</p>
              </div>
            </div>
          </motion.div>
          <div id="hero-panel" role="tabpanel" aria-labelledby={`hero-tab-${index}`} aria-live="polite">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={slide.id} initial="enter" animate="center" exit="exit">
                <motion.p
                  variants={fade(0.1, reduce)}
                  className="mb-6 flex items-center gap-4 text-label font-medium uppercase tracking-[0.36em] text-gold-light"
                >
                  <motion.span
                    aria-hidden
                    className="h-px w-12 origin-left bg-gold-light"
                    variants={reduce ? undefined : line}
                  />
                  {slide.eyebrow}
                </motion.p>

                <h1 className="font-display text-[3.4rem] font-light leading-[0.95] tracking-[-0.01em] sm:text-7xl lg:text-[6.6rem]">
                  <span className="sr-only">
                    {slide.titleLine1} {slide.titleLine2}
                  </span>
                  <MaskLine delay={0.15} reduce={reduce}>
                    {slide.titleLine1}
                  </MaskLine>
                  <MaskLine delay={0.28} reduce={reduce} className="text-foil italic">
                    {slide.titleLine2}
                  </MaskLine>
                </h1>

                <motion.p
                  variants={fade(0.5, reduce)}
                  className="mt-7 max-w-md text-[0.95rem] font-light leading-relaxed text-white/75 md:text-base"
                >
                  {slide.description}
                </motion.p>

                <motion.div variants={fade(0.62, reduce)} className="mt-10 flex flex-wrap items-center gap-4">
                  <Link href={productSlugs.includes(slide.ctaLink.split('/').pop() ?? '') ? slide.ctaLink : '/collections/all'} className={buttonClasses('gold', 'lg', 'group')}>
                    Shop Now · {formatINR(slide.price)}
                    <ArrowRight aria-hidden className="size-4 transition-transform duration-500 group-hover:translate-x-1" />
                  </Link>
                  <Link href="/collections/all" className={buttonClasses('light', 'lg')}>
                    Explore the Range
                  </Link>
                </motion.div>
                <motion.p variants={fade(0.7, reduce)} className="mt-4 text-xs tracking-[0.2em] text-white/50 uppercase">
                  {slide.size} pack
                </motion.p>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        {/* Delivery seal: stays put while the slides change. Desktop only, where there is room beside the copy. */}
        <motion.div
          initial={reduce ? false : { opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1.1, ease: luxeEase, delay: 0.3 }}
          className="hidden shrink-0 rounded-full bg-navy-ink/45 backdrop-blur-sm lg:block"
        >
          <Seal text={SEAL_TEXT} fit className="lg:size-64 xl:size-72" />
          <p className="sr-only">Free home delivery in Delhi NCR</p>
        </motion.div>
      </div>

      {/* ---------------- Tabs, counter and arrows ---------------- */}
      <div className="mx-auto w-full max-w-340 px-5 pb-8 sm:px-8 lg:px-14">
        <div className="flex items-end gap-8 border-t border-white/15 pt-5">
          <div
            ref={tabsRef}
            role="tablist"
            aria-label="Choose a product"
            onKeyDown={onTabKeyDown}
            className={cn('no-scrollbar -mx-6 flex flex-1 gap-8 overflow-x-auto px-6 md:mx-0 md:px-0', locked && 'pointer-events-none')}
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
                  tabIndex={active ? 0 : -1}
                  onClick={() => goTo(i)}
                  className="group relative flex min-w-28 shrink-0 flex-col items-start gap-2 pb-1 text-left md:min-w-36"
                >
                  {/* Progress track: fills over one slide, and its end advances the carousel. */}
                  <span aria-hidden className="absolute -top-5.5 left-0 h-0.5 w-full overflow-hidden bg-transparent">
                    {active ? (
                      <span
                        key={`${index}-${reduce}`}
                        className="block h-full origin-left bg-yellow"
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
                    ) : null}
                  </span>
                  <span
                    className={cn(
                      'font-display text-sm italic transition-colors duration-500',
                      active ? 'text-gold-light' : 'text-white/40 group-hover:text-white/70',
                    )}
                  >
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <span
                    className={cn(
                      'whitespace-nowrap text-label font-medium uppercase tracking-[0.24em] transition-colors duration-500',
                      active ? 'text-white' : 'text-white/45 group-hover:text-white/80',
                    )}
                  >
                    {s.name}
                  </span>
                </button>
              )
            })}
          </div>

          <div className="hidden items-center gap-6 md:flex">
            <p aria-hidden className="font-display text-lg text-white/60">
              <span className="text-3xl text-white">{String(index + 1).padStart(2, '0')}</span>
              <span className="mx-1.5">/</span>
              {String(slides.length).padStart(2, '0')}
            </p>
            <div className="flex gap-2">
              <ArrowButton label="Previous product" onClick={prev}>
                <ArrowLeft aria-hidden className="size-4" />
              </ArrowButton>
              <ArrowButton label="Next product" onClick={next}>
                <ArrowRight aria-hidden className="size-4" />
              </ArrowButton>
            </div>
          </div>
        </div>
      </div>

    </motion.section>
  )
}

/* ------------------------------------------------------------------ */
/* Animation timelines                                                 */
/* ------------------------------------------------------------------ */

function fade(enterDelay: number, reduce: boolean): Variants {
  if (reduce) {
    return {
      enter: { opacity: 0 },
      center: { opacity: 1, transition: { duration: 0.3 } },
      exit: { opacity: 0, transition: { duration: 0.3 } },
    }
  }
  return {
    enter: { y: 24, opacity: 0 },
    center: { y: 0, opacity: 1, transition: { duration: 0.9, ease: luxeEase, delay: enterDelay } },
    exit: { y: -12, opacity: 0, transition: { duration: 0.35, ease: 'easeIn' } },
  }
}

const line: Variants = {
  enter: { scaleX: 0 },
  center: { scaleX: 1, transition: { duration: 0.9, ease: luxeEase, delay: 0.1 } },
  exit: { scaleX: 0, transition: { duration: 0.3 } },
}

/** One headline line that rises out of a mask, like type set into place. */
function MaskLine({
  children,
  delay,
  reduce,
  className,
}: {
  children: React.ReactNode
  delay: number
  reduce: boolean
  className?: string
}) {
  return (
    <span aria-hidden className="block overflow-hidden pb-[0.08em]">
      <motion.span
        className={cn('block', className)}
        variants={
          reduce
            ? fade(0, true)
            : {
                enter: { y: '105%' },
                center: { y: '0%', transition: { duration: 1.1, ease: luxeEase, delay } },
                exit: { y: '-105%', transition: { duration: 0.45, ease: [0.55, 0, 1, 0.45] } },
              }
        }
      >
        {children}
      </motion.span>
    </span>
  )
}

function ArrowButton({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="grid size-12 place-items-center rounded-full border border-white/30 text-white transition-[background-color,border-color,color] duration-500 hover:border-yellow hover:bg-yellow hover:text-navy-ink"
    >
      {children}
    </button>
  )
}
