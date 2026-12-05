'use client'

import { Copy, Loader2 } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'

import { describeOffer, formatPromotionDate, promotionState, type PromotionState } from '@/features/promotions/model'
import type { PromotionWithUsage } from '@/features/promotions/server/promotions'
import { cn } from '@/lib/utils/format'

import { changePromotionStatusAction, duplicatePromotionAction } from '../actions'
import { PromotionBadge } from './badges'

type Filter = 'current' | PromotionState | 'all'

const FILTERS: Array<[Filter, string]> = [
  ['current', 'Live & scheduled'], ['draft', 'Drafts'], ['paused', 'Paused'], ['expired', 'Ended'], ['archived', 'Archived'], ['all', 'All'],
]

/** What staff can do next with an offer in each state. */
const CHANGES: Record<PromotionState, Array<['activate' | 'pause' | 'archive' | 'restore', string]>> = {
  draft: [['activate', 'Activate'], ['archive', 'Archive']],
  live: [['pause', 'Pause'], ['archive', 'Archive']],
  scheduled: [['pause', 'Pause'], ['archive', 'Archive']],
  expired: [['archive', 'Archive']],
  paused: [['activate', 'Resume'], ['archive', 'Archive']],
  archived: [['restore', 'Restore as draft']],
}

export function PromotionList({ promotions, now }: { promotions: PromotionWithUsage[]; now: Date }) {
  const [filter, setFilter] = useState<Filter>('current')
  const rows = promotions.map((promotion) => ({ promotion, state: promotionState(promotion, now) }))
  const matches = (state: PromotionState, value: Filter) =>
    value === 'all' || state === value || (value === 'current' && (state === 'live' || state === 'scheduled'))
  const shown = rows.filter((row) => matches(row.state, filter))

  return (
    <>
      <div role="group" aria-label="Filter offers" className="mt-8 flex flex-wrap gap-2">
        {FILTERS.map(([value, label]) => (
          <button key={value} type="button" aria-pressed={filter === value} onClick={() => setFilter(value)}
            className={cn('inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border px-4 text-sm transition-colors', filter === value ? 'border-navy bg-navy text-white' : 'border-line bg-surface text-navy hover:border-navy/50')}>
            {label}
            <span className={cn('rounded-full px-1.5 text-xs', filter === value ? 'bg-white/15' : 'bg-parchment text-muted')}>{rows.filter((row) => matches(row.state, value)).length}</span>
          </button>
        ))}
      </div>

      {shown.length === 0 ? (
        <p className="mt-6 rounded-card border border-dashed border-line bg-surface px-6 py-14 text-center text-muted">No offers here yet.</p>
      ) : (
        <ul className="mt-6 divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
          {shown.map(({ promotion, state }) => <PromotionRow key={promotion.id} promotion={promotion} state={state} />)}
        </ul>
      )}
    </>
  )
}

function PromotionRow({ promotion, state }: { promotion: PromotionWithUsage; state: PromotionState }) {
  const router = useRouter()
  const [error, setError] = useState('')
  const [pending, startTransition] = useTransition()

  function run(action: () => Promise<{ ok: true; id: string } | { ok: false; message: string }>, openCopy = false) {
    setError('')
    startTransition(async () => {
      try {
        const result = await action()
        if (!result.ok) return setError(result.message)
        if (openCopy) router.push(`/admin/promotions/${result.id}`)
        else router.refresh()
      } catch {
        setError('Could not save. Try again.')
      }
    })
  }

  const schedule = [
    promotion.startsAt && `From ${formatPromotionDate(promotion.startsAt)}`,
    promotion.endsAt && `until ${formatPromotionDate(promotion.endsAt)}`,
  ].filter(Boolean).join(' ')
  const used = promotion.redeemed + promotion.reserved
  return (
    <li className="grid gap-x-6 gap-y-3 px-5 py-4 lg:grid-cols-[minmax(0,1fr)_9rem_8rem_auto] lg:items-center">
      <span className="min-w-0">
        <Link href={`/admin/promotions/${promotion.id}`} className="block truncate text-sm font-medium text-navy underline-offset-4 hover:underline">{promotion.name}</Link>
        <span className="block text-xs text-muted">
          {promotion.code ? <span className="font-mono text-navy">{promotion.code}</span> : 'Automatic'} · {describeOffer(promotion)}
          {promotion.stackable && ' · Combines'}
        </span>
        {schedule && <span className="block text-xs text-muted">{schedule}</span>}
      </span>
      <span><PromotionBadge state={state} /></span>
      <span className="text-sm text-navy">
        {used}{promotion.usageLimit ? ` / ${promotion.usageLimit}` : ''} used
        {promotion.reserved > 0 && <span className="block text-xs text-muted">{promotion.reserved} awaiting payment</span>}
      </span>
      <span className="flex flex-wrap items-center gap-1.5">
        {CHANGES[state].map(([change, label]) => (
          <button key={change} type="button" disabled={pending} onClick={() => run(() => changePromotionStatusAction({ id: promotion.id, change }))}
            className={cn('inline-flex h-9 cursor-pointer items-center rounded-btn px-3 text-xs font-medium uppercase tracking-[0.12em] transition-colors disabled:opacity-50',
              change === 'activate' ? 'bg-navy text-white hover:bg-navy-deep' : 'border border-line text-navy hover:border-navy')}>
            {label}
          </button>
        ))}
        <button type="button" disabled={pending} onClick={() => run(() => duplicatePromotionAction({ id: promotion.id }), true)} aria-label={`Duplicate ${promotion.name}`}
          className="inline-flex size-9 cursor-pointer items-center justify-center rounded-btn border border-line text-navy transition-colors hover:border-navy disabled:opacity-50">
          {pending ? <Loader2 aria-hidden className="size-4 animate-spin" /> : <Copy aria-hidden className="size-4" />}
        </button>
        {error && <p role="alert" className="w-full text-xs text-crimson">{error}</p>}
      </span>
    </li>
  )
}
