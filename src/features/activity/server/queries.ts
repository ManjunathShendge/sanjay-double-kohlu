import 'server-only'

import { getDatabase } from '@/lib/database/postgres'

import type { ActivityCategory, ActivityFilters, ActorType } from '../model'

export const ACTIVITY_PAGE_SIZE = 50

export interface ActivityEntry {
  id: string
  occurredAt: Date
  category: ActivityCategory
  action: string
  actorType: ActorType
  actorId: string | null
  actorEmail: string | null
  targetType: string | null
  targetId: string | null
  summary: string
  detail: Record<string, unknown>
  source: string
  ip: string | null
  userAgent: string | null
}

type Row = {
  id: string; occurred_at: Date; category: ActivityCategory; action: string; actor_type: ActorType
  actor_id: string | null; actor_email: string | null; target_type: string | null; target_id: string | null
  summary: string; detail: Record<string, unknown>; source: string; ip: string | null; user_agent: string | null
}

const toEntry = (row: Row): ActivityEntry => ({
  id: String(row.id), occurredAt: row.occurred_at, category: row.category, action: row.action, actorType: row.actor_type,
  actorId: row.actor_id, actorEmail: row.actor_email, targetType: row.target_type, targetId: row.target_id,
  summary: row.summary, detail: row.detail, source: row.source, ip: row.ip, userAgent: row.user_agent,
})

/** Builds the WHERE clause for the Logs screen. Dates are whole days in India time. */
function where(sql: ReturnType<typeof getDatabase>, filters: Omit<ActivityFilters, 'page'>) {
  const like = `%${filters.query.replace(/[\\%_]/g, (match) => `\\${match}`)}%`
  return sql`TRUE
    ${filters.category ? sql`AND category = ${filters.category}` : sql``}
    ${filters.actor ? sql`AND actor_type = ${filters.actor}` : sql``}
    ${filters.from ? sql`AND occurred_at >= (${filters.from}::date)::timestamp AT TIME ZONE 'Asia/Kolkata'` : sql``}
    ${filters.to ? sql`AND occurred_at < ((${filters.to}::date + 1)::timestamp AT TIME ZONE 'Asia/Kolkata')` : sql``}
    ${filters.query ? sql`AND (actor_email ILIKE ${like} OR target_id ILIKE ${like} OR summary ILIKE ${like} OR ip ILIKE ${like})` : sql``}`
}

/** One page of the log, newest first, plus whether there is another page. */
export async function listActivity(filters: ActivityFilters) {
  const sql = getDatabase()
  const rows = await sql<Row[]>`
    SELECT * FROM activity_log WHERE ${where(sql, filters)}
    ORDER BY occurred_at DESC, id DESC
    LIMIT ${ACTIVITY_PAGE_SIZE + 1} OFFSET ${(filters.page - 1) * ACTIVITY_PAGE_SIZE}`
  return { entries: rows.slice(0, ACTIVITY_PAGE_SIZE).map(toEntry), hasMore: rows.length > ACTIVITY_PAGE_SIZE }
}

/** Up to 10,000 matching entries for a CSV export, newest first. */
export async function exportActivity(filters: Omit<ActivityFilters, 'page'>) {
  const sql = getDatabase()
  const rows = await sql<Row[]>`SELECT * FROM activity_log WHERE ${where(sql, filters)} ORDER BY occurred_at DESC, id DESC LIMIT 10000`
  return rows.map(toEntry)
}

/** Counts for the header tiles: entries today, failed sign-ins and refused access this week. */
export async function getActivitySummary() {
  const [row] = await getDatabase()<{ today: string; staff_today: string; failed_week: string; denied_week: string }[]>`
    SELECT
      count(*) FILTER (WHERE occurred_at >= date_trunc('day', now() AT TIME ZONE 'Asia/Kolkata') AT TIME ZONE 'Asia/Kolkata') AS today,
      count(*) FILTER (WHERE actor_type = 'admin' AND occurred_at >= date_trunc('day', now() AT TIME ZONE 'Asia/Kolkata') AT TIME ZONE 'Asia/Kolkata') AS staff_today,
      count(*) FILTER (WHERE action IN ('auth.sign_in_failed', 'auth.google_sign_in_failed') AND occurred_at >= now() - interval '7 days') AS failed_week,
      count(*) FILTER (WHERE action IN ('admin.access_denied', 'admin.action_denied') AND occurred_at >= now() - interval '7 days') AS denied_week
    FROM activity_log WHERE occurred_at >= now() - interval '7 days'`
  return { today: Number(row.today), staffToday: Number(row.staff_today), failedWeek: Number(row.failed_week), deniedWeek: Number(row.denied_week) }
}

/** Everything one person did, or that happened to their account, newest first. */
export async function listUserActivity(user: { id: string; email: string | null }, limit = 100) {
  const rows = await getDatabase()<Row[]>`
    SELECT * FROM activity_log
    WHERE actor_id = ${user.id} OR (${user.email}::text IS NOT NULL AND lower(actor_email) = lower(${user.email}::text))
      OR (target_type = 'user' AND target_id = ${user.id})
    ORDER BY occurred_at DESC, id DESC LIMIT ${limit}`
  return rows.map(toEntry)
}
