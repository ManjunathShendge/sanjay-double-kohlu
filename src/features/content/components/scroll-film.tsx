'use client'

import { AnimatePresence, motion, useMotionValueEvent, useReducedMotion, useScroll, useTransform } from 'framer-motion'
import { ChevronDown } from 'lucide-react'
import Image from 'next/image'
import { useEffect, useRef, useState } from 'react'

import { luxeEase } from '@/components/ui/reveal'
import { cn } from '@/lib/utils/format'

// The film is a sequence of stills (extracted from the source clip at 15 fps) drawn on a
// canvas as you scroll. Seeking a <video> by scroll stutters in most browsers; stills
// drawn on a canvas stay smooth.
const FRAME_COUNT = 150
const frameSrc = (i: number) => `/videos/kohlu/${String(i + 1).padStart(3, '0')}.webp`

// Load a coarse pass first so scrubbing works early, then fill in every frame.
const LOAD_ORDER = [10, 5, 1].flatMap((step, pass) =>
  Array.from({ length: FRAME_COUNT }, (_, i) => i).filter((i) => i % step === 0 && (pass === 0 || i % [10, 5][pass - 1] !== 0)))

const beats = [
  { label: 'The seed', title: 'It begins with the seed.', text: 'Bold, clean seeds, bought from growers each season, go into the kohlu while they’re fresh.' },
  { label: 'The press', title: 'Pressed slowly.', text: 'The press turns without hurry, crushing the seeds in our double kohlu, the kachi ghani way.' },
  { label: 'The pour', title: 'Liquid gold.', text: 'The oil runs straight from the press: never refined, bleached or deodorised.' },
  { label: 'The bottle', title: 'Sealed as pressed.', text: 'Every batch is checked for purity and taste, then sealed and sent across India.' },
]

/**
 * Full-width, scroll-driven film. The frame tilts in like a card in 3D, settles flat
 * across the screen, then stays pinned while scrolling plays the press from seed to bottle.
 */
export function ScrollFilm() {
  const reduceMotion = useReducedMotion()
  const sectionRef = useRef<HTMLElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const images = useRef<Array<HTMLImageElement | undefined>>([])
  const target = useRef(0)
  const current = useRef(0)
  const [beat, setBeat] = useState(0)
  const [started, setStarted] = useState(false)

  // 0 → section top enters at the bottom of the screen; 1 → its end leaves the top.
  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ['start end', 'end end'] })
  // The first screen of scroll is the 3D entrance; the rest scrubs the film.
  const ENTER = 0.22
  const rotateX = useTransform(scrollYProgress, [0, ENTER], [24, 0])
  const scale = useTransform(scrollYProgress, [0, ENTER], [0.78, 1])
  const radius = useTransform(scrollYProgress, [0, ENTER], [32, 0])
  const film = useTransform(scrollYProgress, [ENTER, 0.97], [0, 1], { clamp: true })
  const progressWidth = useTransform(film, (value) => `${value * 100}%`)

  useMotionValueEvent(film, 'change', (value) => {
    target.current = value * (FRAME_COUNT - 1)
    setBeat(Math.min(beats.length - 1, Math.floor(value * beats.length)))
    setStarted(value > 0.02)
  })

  // Fetch frames once the section is near, so the rest of the page loads first.
  useEffect(() => {
    if (reduceMotion) return
    const section = sectionRef.current
    if (!section) return
    let cancelled = false
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      observer.disconnect()
      ;(async () => {
        for (const i of LOAD_ORDER) {
          if (cancelled) return
          const img = new window.Image()
          img.decoding = 'async'
          img.src = frameSrc(i)
          try { await img.decode() } catch { continue }
          images.current[i] = img
        }
      })()
    }, { rootMargin: '1200px 0px' })
    observer.observe(section)
    return () => { cancelled = true; observer.disconnect() }
  }, [reduceMotion])

  // Draw loop: ease toward the scroll position and paint the nearest loaded frame,
  // cropped to cover the canvas. It only runs while the section is on screen.
  useEffect(() => {
    if (reduceMotion) return
    const canvas = canvasRef.current
    const section = sectionRef.current
    if (!canvas || !section) return
    const context = canvas.getContext('2d')
    if (!context) return
    let frame = 0
    let drawn = -1
    let visible = false

    function resize() {
      const ratio = Math.min(window.devicePixelRatio || 1, 2)
      canvas!.width = Math.round(canvas!.clientWidth * ratio)
      canvas!.height = Math.round(canvas!.clientHeight * ratio)
      drawn = -1
    }
    function nearestLoaded(index: number) {
      for (let d = 0; d < FRAME_COUNT; d++) {
        const before = images.current[index - d]
        if (before) return before
        const after = images.current[index + d]
        if (after) return after
      }
      return undefined
    }
    function tick() {
      current.current += (target.current - current.current) * 0.16
      const index = Math.max(0, Math.min(FRAME_COUNT - 1, Math.round(current.current)))
      const img = nearestLoaded(index)
      if (img && (index !== drawn || drawn === -1)) {
        const { width, height } = canvas!
        const scaleToCover = Math.max(width / img.naturalWidth, height / img.naturalHeight)
        const w = img.naturalWidth * scaleToCover
        const h = img.naturalHeight * scaleToCover
        context!.drawImage(img, (width - w) / 2, (height - h) / 2, w, h)
        drawn = images.current[index] ? index : -1
      }
      if (visible) frame = requestAnimationFrame(tick)
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      cancelAnimationFrame(frame)
      if (visible) frame = requestAnimationFrame(tick)
    })
    observer.observe(section)
    const resizeObserver = new ResizeObserver(resize)
    resizeObserver.observe(canvas)
    resize()
    return () => { observer.disconnect(); resizeObserver.disconnect(); cancelAnimationFrame(frame) }
  }, [reduceMotion])

  if (reduceMotion) {
    return (
      <section aria-labelledby="film-title" className="bg-navy-ink py-16 text-white md:py-24">
        <div className="relative mx-auto aspect-video w-full max-w-6xl">
          <Image src={frameSrc(FRAME_COUNT - 1)} alt="A bottle filled with oil beside the press" fill sizes="100vw" className="object-cover" />
        </div>
        <ol className="mx-auto mt-10 grid max-w-6xl gap-8 px-5 sm:grid-cols-2 lg:grid-cols-4">
          {beats.map((b, i) => (
            <li key={b.label}>
              <p className="font-display text-lg italic text-gold-light">0{i + 1} · {b.label}</p>
              <h3 id={i === 0 ? 'film-title' : undefined} className="mt-1 font-display text-2xl">{b.title}</h3>
              <p className="mt-2 text-sm font-light text-white/70">{b.text}</p>
            </li>
          ))}
        </ol>
      </section>
    )
  }

  return (
    <section ref={sectionRef} aria-labelledby="film-title" className="relative h-[460vh] bg-ivory">
      <div className="sticky top-0 h-dvh w-full overflow-hidden [perspective:1600px]">
        <motion.div
          style={{ rotateX, scale, borderRadius: radius }}
          className="absolute inset-0 origin-[50%_85%] overflow-hidden bg-navy-ink shadow-[0_40px_120px_-40px_rgb(7_13_38/0.7)] will-change-transform"
        >
          {/* The first frame shows at once; the canvas paints over it as frames load. */}
          <Image src={frameSrc(0)} alt="" fill preload sizes="100vw" className="object-cover" />
          <canvas ref={canvasRef} aria-hidden className="absolute inset-0 size-full" />
          <span aria-hidden className="pointer-events-none absolute inset-0 bg-linear-to-r from-navy-ink/85 via-navy-ink/35 to-transparent" />
          <span aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-linear-to-t from-navy-ink/80 to-transparent" />

          <div className="absolute inset-x-0 bottom-0 mx-auto w-full max-w-340 px-5 pb-16 sm:px-8 md:pb-24 lg:px-14">
            <p className="flex items-center gap-3 text-label font-medium uppercase tracking-[0.32em] text-gold-light">
              <span aria-hidden className="h-px w-8 bg-gold-light/70" /> From seed to bottle
            </p>
            <h2 id="film-title" className="sr-only">From seed to bottle, in four steps</h2>
            <div className="relative mt-5 min-h-56 max-w-xl text-white md:min-h-60">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={beat}
                  initial={{ opacity: 0, y: 28, filter: 'blur(6px)' }}
                  animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                  exit={{ opacity: 0, y: -18, filter: 'blur(6px)' }}
                  transition={{ duration: 0.6, ease: luxeEase }}
                >
                  <p className="font-display text-xl italic text-gold-light">0{beat + 1} · {beats[beat].label}</p>
                  <p className="mt-2 font-display text-5xl font-light leading-[1.02] md:text-7xl">{beats[beat].title}</p>
                  <p className="mt-5 max-w-md text-base font-light leading-relaxed text-white/80">{beats[beat].text}</p>
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Progress: a gold line across the four steps. */}
            <div aria-hidden className="mt-6 hidden max-w-xl sm:block">
              <div className="relative h-px bg-white/20">
                <motion.span style={{ width: progressWidth }} className="absolute inset-y-0 left-0 bg-gold-light" />
              </div>
              <ol className="mt-3 grid grid-cols-4 text-micro uppercase tracking-[0.2em]">
                {beats.map((b, i) => (
                  <li key={b.label} className={cn('transition-colors duration-500', i <= beat ? 'text-gold-light' : 'text-white/40')}>{b.label}</li>
                ))}
              </ol>
            </div>
            {/* Screen readers get every step at once. */}
            <ol className="sr-only">
              {beats.map((b) => <li key={b.label}>{b.title} {b.text}</li>)}
            </ol>
          </div>

          <AnimatePresence>
            {!started && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, y: 10 }}
                className="absolute bottom-6 right-6 hidden items-center gap-2 text-micro uppercase tracking-[0.24em] text-white/70 md:flex"
              >
                Scroll to press
                <motion.span animate={{ y: [0, 5, 0] }} transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}>
                  <ChevronDown aria-hidden className="size-4" />
                </motion.span>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </div>
    </section>
  )
}
