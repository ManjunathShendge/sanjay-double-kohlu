'use client'

import { useId, useRef, useState } from 'react'

import { cn, formatINRMinor } from '@/lib/utils/format'

// Formatted by hand rather than with Intl: Node and browsers ship different locale
// data, and any difference in this text breaks hydration.
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

/** "YYYY-MM-DD" → "4 Dec", or "Fri, 4 Dec" with the weekday. */
function formatDay(iso: string, withWeekday = false) {
  const [year, month, day] = iso.split('-').map(Number)
  const label = `${day} ${MONTHS[month - 1]}`
  return withWeekday ? `${WEEKDAYS[new Date(Date.UTC(year, month - 1, day)).getUTCDay()]}, ${label}` : label
}

/** Rupees in Indian units for the axis: ₹500, ₹2.5K, ₹1.2L, ₹3Cr. */
function compactRupees(rupees: number) {
  const units: Array<[number, string]> = [[1e7, 'Cr'], [1e5, 'L'], [1e3, 'K']]
  const [size, suffix] = units.find(([unit]) => rupees >= unit) ?? [1, '']
  return `₹${Number((rupees / size).toFixed(1))}${suffix}`
}

/** A round step (1, 2, 2.5 or 5 × 10ⁿ) that splits `max` into about four bands. */
function niceStep(max: number) {
  const raw = max / 4
  const power = 10 ** Math.floor(Math.log10(raw))
  return ([1, 2, 2.5, 5, 10].find((m) => m * power >= raw) ?? 10) * power
}

export interface RevenuePoint {
  date: string
  revenueMinor: number
  orders: number
}

/** Daily paid revenue as a line over a faint wash, with a crosshair tooltip. */
export function RevenueChart({ points }: { points: RevenuePoint[] }) {
  const plotRef = useRef<HTMLDivElement>(null)
  const [active, setActive] = useState<number | null>(null)
  // React ids may contain characters that SVG url() references cannot carry.
  const washId = `wash-${useId().replace(/[^a-zA-Z0-9]/g, '')}`

  const empty = points.every((p) => p.revenueMinor === 0)
  // Rupees on the axis; an empty chart still gets a sensible ₹0–₹1K scale.
  const max = Math.max(...points.map((p) => p.revenueMinor / 100), 0)
  const step = niceStep(max > 0 ? max : 1000)
  const top = max > 0 ? Math.max(step, Math.ceil(max / step) * step) : step * 4
  const ticks = Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step)

  const last = points.length - 1
  const x = (i: number) => (last === 0 ? 50 : (i / last) * 100)
  const y = (minor: number) => 100 - (minor / 100 / top) * 100
  const line = points.map((p, i) => `${i ? 'L' : 'M'}${x(i) * 10},${y(p.revenueMinor) * 10}`).join(' ')
  const area = `${line} L${x(last) * 10},1000 L${x(0) * 10},1000 Z`

  // About six date labels whatever the range, always including the first and last day.
  const every = Math.max(1, Math.ceil(points.length / 6))
  const labelled = points.map((_, i) => i).filter((i) => i === last || (i % every === 0 && last - i >= every / 2))

  function onMove(e: React.PointerEvent) {
    const box = plotRef.current?.getBoundingClientRect()
    if (!box || last < 0) return
    const ratio = Math.min(1, Math.max(0, (e.clientX - box.left) / box.width))
    setActive(Math.round(ratio * last))
  }

  const shown = active ?? (empty ? null : last)
  const point = shown === null ? null : points[shown]
  const hovering = active !== null

  return (
    <figure className="flex flex-1 flex-col">
      <div className="flex flex-1 gap-3">
        <div aria-hidden className="relative w-12 shrink-0">
          {ticks.map((tick) => (
            <span key={tick} className="absolute right-0 -translate-y-1/2 text-xs lining-nums tabular-nums text-muted" style={{ top: `${100 - (tick / top) * 100}%` }}>
              {compactRupees(tick)}
            </span>
          ))}
        </div>
        <div
          ref={plotRef}
          onPointerMove={onMove}
          onPointerLeave={() => setActive(null)}
          className="relative min-h-64 flex-1 touch-pan-y"
        >
          {ticks.map((tick) => (
            <div key={tick} aria-hidden className="absolute inset-x-0 h-px bg-line/70" style={{ top: `${100 - (tick / top) * 100}%` }} />
          ))}
          <svg aria-hidden viewBox="0 0 1000 1000" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible">
            <defs>
              <linearGradient id={washId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#13205a" stopOpacity="0.16" />
                <stop offset="100%" stopColor="#13205a" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path d={area} fill={`url(#${washId})`} />
            <path d={line} fill="none" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" className="stroke-navy" />
          </svg>

          {point && shown !== null && (
            <>
              {hovering && <div aria-hidden className="absolute inset-y-0 w-px bg-navy/25" style={{ left: `${x(shown)}%` }} />}
              <div
                aria-hidden
                className="absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-navy ring-2 ring-surface"
                style={{ left: `${x(shown)}%`, top: `${y(point.revenueMinor)}%` }}
              />
              {hovering && <div
                className={cn(
                  'pointer-events-none absolute top-2 z-10 w-max rounded-lg border border-line bg-surface px-3.5 py-2.5 shadow-lift',
                  x(shown) > 60 ? '-translate-x-[calc(100%+0.75rem)]' : 'translate-x-3',
                )}
                style={{ left: `${x(shown)}%` }}
              >
                <p className="text-xs text-muted">{formatDay(point.date, true)}</p>
                <p className="mt-0.5 text-base font-semibold text-navy">{formatINRMinor(point.revenueMinor)}</p>
                <p className="text-xs text-muted">{point.orders} paid {point.orders === 1 ? 'order' : 'orders'}</p>
              </div>}
            </>
          )}

          {empty && (
            <p className="absolute inset-x-0 top-1/3 text-center text-sm text-muted">No paid orders in this period yet.</p>
          )}
        </div>
      </div>
      <div aria-hidden className="relative ml-15 mt-3 h-4">
        {labelled.map((i, n) => (
          <span
            key={points[i].date}
            // Phones keep every other label so the dates never run into each other.
            className={cn(
              'absolute whitespace-nowrap text-xs text-muted',
              i === 0 ? '' : i === last ? '-translate-x-full' : '-translate-x-1/2',
              n % 2 === 1 && i !== last && 'max-sm:hidden',
            )}
            style={{ left: `${x(i)}%` }}
          >
            {formatDay(points[i].date)}
          </span>
        ))}
      </div>
      <table className="sr-only">
        <caption>Paid revenue by day</caption>
        <thead><tr><th scope="col">Day</th><th scope="col">Revenue</th><th scope="col">Paid orders</th></tr></thead>
        <tbody>
          {points.map((p) => (
            <tr key={p.date}><td>{formatDay(p.date, true)}</td><td>{formatINRMinor(p.revenueMinor)}</td><td>{p.orders}</td></tr>
          ))}
        </tbody>
      </table>
    </figure>
  )
}

export interface DonutSlice {
  key: string
  label: string
  value: number
  color: string
}

const RADIUS = 70
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

/** Part-to-whole ring with a legend that always shows each count and share. */
export function DonutChart({ slices, centerLabel }: { slices: DonutSlice[]; centerLabel: string }) {
  const [active, setActive] = useState<string | null>(null)
  const total = slices.reduce((sum, s) => sum + s.value, 0)
  // A 2px gap in the surface color between neighbouring slices.
  const gap = slices.filter((s) => s.value > 0).length > 1 ? 2 : 0
  const focus = slices.find((s) => s.key === active)

  const length = (value: number) => (total ? (value / total) * CIRCUMFERENCE : 0)
  const arcs = slices.map((slice, i) => ({
    ...slice,
    dash: Math.max(0, length(slice.value) - gap),
    offset: slices.slice(0, i).reduce((sum, s) => sum + length(s.value), 0),
  }))

  return (
    <div className="@container flex flex-1">
    <div className="flex flex-1 flex-col items-center gap-6 @md:flex-row @md:gap-10">
      <div className="relative size-48 shrink-0">
        <svg viewBox="0 0 180 180" className="size-full -rotate-90" aria-hidden>
          <circle cx="90" cy="90" r={RADIUS} fill="none" strokeWidth="20" className="stroke-parchment" />
          {arcs.map((arc) => arc.dash > 0 && (
            <circle
              key={arc.key}
              cx="90"
              cy="90"
              r={RADIUS}
              fill="none"
              strokeWidth={active === arc.key ? 24 : 20}
              stroke={arc.color}
              strokeDasharray={`${arc.dash} ${CIRCUMFERENCE - arc.dash}`}
              strokeDashoffset={-arc.offset}
              onPointerEnter={() => setActive(arc.key)}
              onPointerLeave={() => setActive(null)}
              className={cn('transition-[stroke-width,opacity] duration-200', active && active !== arc.key && 'opacity-35')}
            />
          ))}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-3xl font-semibold tracking-tight text-navy">{focus ? focus.value : total}</span>
          <span className="mt-0.5 max-w-24 text-xs leading-snug text-muted">{focus ? focus.label : centerLabel}</span>
        </div>
      </div>
      <ul className="w-full min-w-0 flex-1 divide-y divide-line/70">
        {slices.map((slice) => (
          <li
            key={slice.key}
            onPointerEnter={() => setActive(slice.key)}
            onPointerLeave={() => setActive(null)}
            className={cn('flex items-center gap-3 py-2.5 text-sm transition-opacity', active && active !== slice.key && 'opacity-50')}
          >
            <span aria-hidden className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: slice.color }} />
            <span className="min-w-0 flex-1 truncate text-ink">{slice.label}</span>
            <span className="font-medium lining-nums tabular-nums text-navy">{slice.value}</span>
            <span className="w-12 text-right text-xs lining-nums tabular-nums text-muted">{total ? `${Math.round((slice.value / total) * 1000) / 10}%` : '0%'}</span>
          </li>
        ))}
      </ul>
    </div>
    </div>
  )
}
