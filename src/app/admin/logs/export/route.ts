import { parseActivityFilters } from '@/features/activity/model'
import { exportActivity } from '@/features/activity/server/queries'
import { recordActivity } from '@/features/activity/server/record'
import { getAdminForAction } from '@/features/admin/server/auth'

const dateTime = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'medium', timeZone: 'Asia/Kolkata' })

/** Quotes a CSV cell, and defuses values a spreadsheet would run as a formula. */
function cell(value: unknown) {
  let text = value === null || value === undefined ? '' : typeof value === 'string' ? value : JSON.stringify(value)
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`
  return `"${text.replace(/"/g, '""')}"`
}

/** The filtered activity log as a CSV download (up to 10,000 rows). Staff only, and logged. */
export async function GET(request: Request) {
  const admin = await getAdminForAction('exportLogs')
  if (!admin) return new Response('Not found', { status: 404 })
  const url = new URL(request.url)
  const parsed = parseActivityFilters(Object.fromEntries(url.searchParams))
  const filters = { category: parsed.category, actor: parsed.actor, query: parsed.query, from: parsed.from, to: parsed.to }
  const entries = await exportActivity(filters)
  await recordActivity({
    category: 'admin', action: 'admin.logs_exported', actorType: 'admin', actorId: admin.id, actorEmail: admin.email,
    targetType: 'page', targetId: 'Logs', summary: `Exported ${entries.length} log entries as CSV`, detail: filters as unknown as Record<string, unknown>,
  }, request)
  const header = ['Time (India)', 'Type', 'Action', 'Summary', 'Who', 'Role', 'Target type', 'Target', 'Source', 'IP', 'Browser', 'Details']
  const lines = entries.map((entry) => [
    dateTime.format(entry.occurredAt), entry.category, entry.action, entry.summary, entry.actorEmail, entry.actorType,
    entry.targetType, entry.targetId, entry.source, entry.ip, entry.userAgent, entry.detail,
  ].map(cell).join(','))
  const stamp = new Date().toISOString().slice(0, 10)
  return new Response(`﻿${[header.map(cell).join(','), ...lines].join('\r\n')}`, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="activity-log-${stamp}.csv"`,
      'Cache-Control': 'private, no-store',
    },
  })
}
