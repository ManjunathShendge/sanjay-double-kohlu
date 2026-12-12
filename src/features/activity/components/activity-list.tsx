import Link from 'next/link'

import { cn } from '@/lib/utils/format'

import { ACTOR_LABEL, CATEGORY_LABEL, type ActivityCategory } from '../model'
import type { ActivityEntry } from '../server/queries'

const pill = 'inline-flex items-center whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-medium'

// Security events stand out in crimson; money in gold; staff work in navy.
const categoryTone: Record<ActivityCategory, string> = {
  security: 'border-crimson/30 bg-crimson text-white',
  auth: 'border-navy/20 bg-navy-soft text-navy',
  account: 'border-navy/20 bg-navy-soft text-navy',
  cart: 'border-line bg-parchment text-muted',
  order: 'border-gold/40 bg-gold-soft text-gold-ink',
  payment: 'border-gold/40 bg-gold-soft text-gold-ink',
  delivery: 'border-navy/20 bg-navy-soft text-navy',
  stock: 'border-navy/20 bg-navy-soft text-navy',
  offer: 'border-gold/40 bg-gold-soft text-gold-ink',
  content: 'border-line bg-parchment text-muted',
  enquiry: 'border-line bg-parchment text-muted',
  review: 'border-line bg-parchment text-muted',
  admin: 'border-navy bg-navy text-white',
}

const dateTime = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', second: '2-digit', timeZone: 'Asia/Kolkata' })
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** Where an entry's subject lives in the admin, when it has a page. */
function targetHref(entry: ActivityEntry): string | null {
  const id = entry.targetId
  if (!id) return null
  if (entry.targetType === 'order' && /^SDK-[A-Z0-9]{8}$/.test(id)) return `/admin/orders/${id}`
  if (entry.targetType === 'user' && uuid.test(id)) return `/admin/users/${id}`
  if (entry.targetType === 'offer' && uuid.test(id)) return `/admin/promotions/${id}`
  if (entry.targetType === 'sku') return '/admin/stock'
  return null
}

/** Readable browser name from a user agent, enough to tell devices apart. */
function device(userAgent: string | null) {
  if (!userAgent) return null
  const os = /Android/.test(userAgent) ? 'Android' : /iPhone|iPad/.test(userAgent) ? 'iPhone/iPad' : /Windows/.test(userAgent) ? 'Windows' : /Mac OS/.test(userAgent) ? 'Mac' : /Linux/.test(userAgent) ? 'Linux' : null
  const browser = /Edg\//.test(userAgent) ? 'Edge' : /Chrome\//.test(userAgent) ? 'Chrome' : /Firefox\//.test(userAgent) ? 'Firefox' : /Safari\//.test(userAgent) ? 'Safari' : /okhttp|Expo|CFNetwork/.test(userAgent) ? 'App' : null
  return [browser, os].filter(Boolean).join(' on ') || 'Other'
}

export function ActivityList({ entries, empty }: { entries: ActivityEntry[]; empty: string }) {
  if (!entries.length) return <p className="rounded-card border border-dashed border-line bg-surface px-6 py-16 text-center text-muted">{empty}</p>
  return (
    <ol className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
      {entries.map((entry) => {
        const href = targetHref(entry)
        const who = entry.actorEmail ?? (entry.actorType === 'system' ? 'Automatic' : entry.actorType === 'guest' ? 'Anonymous visitor' : 'Unknown')
        const deviceName = device(entry.userAgent)
        return (
          <li key={entry.id} className="grid gap-x-6 gap-y-2 px-5 py-4 md:grid-cols-[11rem_minmax(0,1fr)_15rem]">
            <div className="text-xs text-muted">
              <time dateTime={entry.occurredAt.toISOString()} className="block text-navy">{dateTime.format(entry.occurredAt)}</time>
              <span className={cn(pill, 'mt-1.5', categoryTone[entry.category] ?? categoryTone.content)}>{CATEGORY_LABEL[entry.category] ?? entry.category}</span>
            </div>
            <div className="min-w-0">
              <p className="text-sm text-navy">{entry.summary}</p>
              <p className="mt-1 text-xs text-muted">
                <span className="font-mono">{entry.action}</span>
                {entry.targetId && <> · {href ? <Link href={href} className="text-gold-ink underline-offset-4 hover:underline">{entry.targetId}</Link> : <span className="break-all">{entry.targetId}</span>}</>}
              </p>
              {(Object.keys(entry.detail).length > 0 || entry.userAgent) && (
                <details className="mt-2 text-xs">
                  <summary className="inline-flex min-h-8 cursor-pointer items-center text-muted hover:text-navy">Details</summary>
                  <pre className="mt-2 max-h-64 overflow-auto whitespace-pre-wrap break-all rounded-btn bg-parchment p-3 font-mono text-[0.7rem] leading-relaxed text-navy">
                    {JSON.stringify({ ...entry.detail, ...(entry.userAgent ? { userAgent: entry.userAgent } : {}) }, null, 2)}
                  </pre>
                </details>
              )}
            </div>
            <div className="min-w-0 text-xs text-muted md:text-right">
              <p className="truncate text-navy">
                {entry.actorId && uuid.test(entry.actorId)
                  ? <Link href={`/admin/users/${entry.actorId}`} className="hover:underline">{who}</Link>
                  : who}
              </p>
              <p className="mt-0.5">{ACTOR_LABEL[entry.actorType]} · {entry.source}</p>
              {(entry.ip || deviceName) && <p className="mt-0.5 truncate">{[entry.ip, deviceName].filter(Boolean).join(' · ')}</p>}
            </div>
          </li>
        )
      })}
    </ol>
  )
}
