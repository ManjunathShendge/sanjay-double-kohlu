'use client'

import { Loader2, Search } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useMemo, useState, useTransition } from 'react'

import { cn } from '@/lib/utils/format'

import { setStockAction, untrackStockAction } from '../actions'
import type { StockRow } from '../server/stock'
import { LOW_STOCK } from '../model'

type Filter = 'all' | 'tracked' | 'low' | 'untracked'

const available = (row: StockRow) => row.onHand - row.reserved

/** Searchable list of every pack with an inline stock editor per row. */
export function StockEditor({ rows }: { rows: StockRow[] }) {
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const counts = {
    all: rows.length,
    tracked: rows.filter((row) => row.tracked).length,
    low: rows.filter((row) => row.tracked && available(row) <= LOW_STOCK).length,
    untracked: rows.filter((row) => !row.tracked).length,
  }
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase()
    return rows.filter((row) =>
      (filter === 'all' || (filter === 'tracked' && row.tracked) || (filter === 'untracked' && !row.tracked) || (filter === 'low' && row.tracked && available(row) <= LOW_STOCK))
      && (!q || `${row.productName} ${row.packLabel} ${row.sku}`.toLowerCase().includes(q)))
  }, [rows, query, filter])

  return (
    <>
      <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
        <div role="group" aria-label="Filter packs" className="flex flex-wrap gap-2">
          {([['all', 'All packs'], ['tracked', 'Tracked'], ['low', `Low (≤ ${LOW_STOCK})`], ['untracked', 'Not tracked']] as const).map(([value, label]) => (
            <button key={value} type="button" aria-pressed={filter === value} onClick={() => setFilter(value)}
              className={cn('inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border px-4 text-sm transition-colors', filter === value ? 'border-navy bg-navy text-white' : 'border-line bg-surface text-navy hover:border-navy/50')}>
              {label}<span className={cn('rounded-full px-1.5 text-xs', filter === value ? 'bg-white/15' : value === 'low' && counts.low ? 'bg-crimson text-white' : 'bg-parchment text-muted')}>{counts[value]}</span>
            </button>
          ))}
        </div>
        <div className="relative w-full max-w-xs">
          <label htmlFor="stock-search" className="sr-only">Search packs</label>
          <Search aria-hidden className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <input id="stock-search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search product or SKU" className="h-11 w-full rounded-full border border-line bg-surface pl-11 pr-4 text-sm text-navy outline-none focus:border-gold" />
        </div>
      </div>

      {shown.length === 0 ? (
        <p className="mt-6 rounded-card border border-dashed border-line bg-surface px-6 py-14 text-center text-muted">No packs match.</p>
      ) : (
        <ul className="mt-6 divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
          <li aria-hidden className="hidden grid-cols-[minmax(0,1fr)_9rem_8rem_minmax(0,22rem)] gap-6 bg-ivory px-5 py-3 text-xs uppercase tracking-[0.14em] text-muted lg:grid">
            <span>Product</span><span>Status</span><span>Can sell</span><span>Stock on hand</span>
          </li>
          {shown.map((row) => <StockRowEditor key={row.sku} row={row} />)}
        </ul>
      )}
    </>
  )
}

function StockRowEditor({ row }: { row: StockRow }) {
  const router = useRouter()
  const [value, setValue] = useState(row.tracked ? String(row.onHand) : '')
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null)
  const [pending, startTransition] = useTransition()
  const canSell = available(row)
  const status = row.hiddenInStudio
    ? { label: 'Hidden in Studio', tone: 'bg-parchment text-muted' }
    : !row.tracked ? { label: 'Unlimited', tone: 'bg-navy-soft text-navy' }
    : canSell <= 0 ? { label: 'Sold out', tone: 'bg-crimson text-white' }
    : canSell <= LOW_STOCK ? { label: 'Low stock', tone: 'bg-gold-soft text-gold-ink' }
    : { label: 'In stock', tone: 'bg-navy-soft text-navy' }

  function run(action: () => Promise<{ ok: boolean; message: string }>) {
    setResult(null)
    startTransition(async () => {
      try {
        const next = await action()
        setResult(next)
        if (next.ok) router.refresh()
      } catch {
        setResult({ ok: false, message: 'Could not save. Try again.' })
      }
    })
  }

  const inputId = `stock-${row.sku}`
  return (
    <li className="grid gap-x-6 gap-y-3 px-5 py-4 lg:grid-cols-[minmax(0,1fr)_9rem_8rem_minmax(0,22rem)] lg:items-center">
      <span className="min-w-0">
        <span className="block truncate text-sm text-navy">{row.productName}</span>
        <span className="block text-xs text-muted">{row.packLabel} · <span className="font-mono">{row.sku}</span></span>
      </span>
      <span><span className={cn('inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium', status.tone)}>{status.label}</span></span>
      <span className="text-sm text-navy">
        {row.tracked ? <>{Math.max(0, canSell)}{row.reserved > 0 && <span className="block text-xs text-muted">{row.reserved} held for payment</span>}</> : <span className="text-muted">No limit</span>}
      </span>
      <form
        onSubmit={(event) => { event.preventDefault(); run(() => setStockAction({ sku: row.sku, count: value })) }}
        className="flex flex-wrap items-center gap-2"
      >
        <label htmlFor={inputId} className="sr-only">Stock on hand for {row.productName}, {row.packLabel}</label>
        <input id={inputId} value={value} onChange={(event) => { setValue(event.target.value.replace(/[^\d]/g, '')); setResult(null) }}
          inputMode="numeric" placeholder={row.tracked ? '0' : 'Set a count'} maxLength={6}
          className="h-10 w-28 rounded-btn border border-line bg-white px-3 text-sm text-navy outline-none focus:border-gold" />
        <button type="submit" disabled={pending || value === '' || (row.tracked && value === String(row.onHand))}
          className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-btn bg-navy px-4 text-xs font-medium uppercase tracking-[0.14em] text-white transition-colors hover:bg-navy-deep disabled:cursor-default disabled:opacity-40">
          {pending && <Loader2 aria-hidden className="size-3.5 animate-spin" />}{row.tracked ? 'Save' : 'Track'}
        </button>
        {row.tracked && (
          <button type="button" disabled={pending} onClick={() => run(() => untrackStockAction({ sku: row.sku }))}
            className="inline-flex h-10 cursor-pointer items-center px-2 text-xs text-muted underline-offset-4 hover:text-navy hover:underline disabled:opacity-40">
            Stop tracking
          </button>
        )}
        {result && <p role={result.ok ? 'status' : 'alert'} className={cn('w-full text-xs', result.ok ? 'text-navy' : 'text-crimson')}>{result.message}</p>}
      </form>
    </li>
  )
}
