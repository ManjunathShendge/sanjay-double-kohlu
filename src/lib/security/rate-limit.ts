import 'server-only'

import crypto from 'node:crypto'

import { getDatabase, hasDatabaseConfig } from '@/lib/database/postgres'
import { reportError } from '@/lib/monitoring'

export type RateScope = 'sign_in' | 'sign_up' | 'auth_email' | 'order_lookup' | 'coupon'

/** Salted, so the table never holds an IP address, email or coupon code as typed. */
const hash = (value: string) => crypto.createHash('sha256').update(`${process.env.DATABASE_URL ?? ''}:${value}`).digest('hex')

/**
 * Whether any subject has reached its limit in the last hour. Hits with a detail count
 * once per distinct detail. A database problem lets the request through: a limit must
 * never stop customers signing in or checking out.
 */
export async function isRateLimited(scope: RateScope, limits: Array<{ subject: string; max: number }>): Promise<boolean> {
  if (!hasDatabaseConfig() || !limits.length) return false
  try {
    const hashes = limits.map((limit) => hash(limit.subject))
    const rows = await getDatabase()<{ subject: string; hits: number }[]>`
      SELECT subject, count(DISTINCT coalesce(detail, id::text))::int AS hits FROM security_rate_hits
      WHERE scope = ${scope} AND subject = ANY(${hashes}) AND created_at > now() - interval '1 hour'
      GROUP BY subject`
    return rows.some((row) => row.hits >= limits[hashes.indexOf(row.subject)].max)
  } catch (error) {
    reportError(error, { area: 'security', step: 'rate-limit-check', scope })
    return false
  }
}

/** Counts one attempt against each subject. */
export async function recordRateHit(scope: RateScope, subjects: string[], detail?: string): Promise<void> {
  if (!hasDatabaseConfig() || !subjects.length) return
  try {
    const sql = getDatabase()
    const rows = subjects.map((subject) => ({ scope, subject: hash(subject), detail: detail === undefined ? null : hash(detail) }))
    await sql`INSERT INTO security_rate_hits ${sql(rows)}`
    await sql`DELETE FROM security_rate_hits WHERE created_at < now() - interval '1 day'`
  } catch (error) {
    reportError(error, { area: 'security', step: 'rate-limit-record', scope })
  }
}
