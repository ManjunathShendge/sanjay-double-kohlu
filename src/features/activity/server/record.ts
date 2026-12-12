import 'server-only'

import { headers } from 'next/headers'

import { getDatabase, hasDatabaseConfig } from '@/lib/database/postgres'
import { mobileContext } from '@/lib/mobile-context'
import { reportError } from '@/lib/monitoring'

import { clientIp, type ActivityCategory, type ActorType } from '../model'

export interface ActivityInput {
  category: ActivityCategory
  /** Dotted name, for example "security.sign_in_failed". */
  action: string
  actorType: ActorType
  actorId?: string | null
  actorEmail?: string | null
  targetType?: string | null
  targetId?: string | null
  summary: string
  detail?: Record<string, unknown>
  /** Defaults to "app" inside the mobile API and "web" elsewhere. */
  source?: 'web' | 'app' | 'webhook' | 'studio'
}

/** IP address and browser of the current request, when there is one. */
async function requestContext(): Promise<{ ip: string | null; userAgent: string | null }> {
  try {
    const h = await headers()
    return {
      ip: clientIp([h.get('x-nf-client-connection-ip'), h.get('x-forwarded-for'), h.get('x-real-ip')]),
      userAgent: h.get('user-agent')?.slice(0, 400) ?? null,
    }
  } catch {
    return { ip: null, userAgent: null }
  }
}

/**
 * Adds one entry to the activity log, with the request's IP address and browser.
 * Never throws: a logging problem must not stop a sign-in, an order or an admin task.
 * Data changes (orders, payments, stock, accounts) are logged by database triggers.
 */
export async function recordActivity(input: ActivityInput, request?: Request): Promise<void> {
  if (!hasDatabaseConfig()) return
  try {
    const context = request
      ? {
          ip: clientIp([request.headers.get('x-nf-client-connection-ip'), request.headers.get('x-forwarded-for'), request.headers.get('x-real-ip')]),
          userAgent: request.headers.get('user-agent')?.slice(0, 400) ?? null,
        }
      : await requestContext()
    const source = input.source ?? (mobileContext.getStore() ? 'app' : 'web')
    await getDatabase()`
      INSERT INTO activity_log (category, action, actor_type, actor_id, actor_email, target_type, target_id, summary, detail, source, ip, user_agent)
      VALUES (${input.category}, ${input.action}, ${input.actorType}, ${input.actorId ?? null}, ${input.actorEmail?.toLowerCase() ?? null},
        ${input.targetType ?? null}, ${input.targetId ?? null}, ${input.summary.slice(0, 500)}, ${getDatabase().json((input.detail ?? {}) as never)},
        ${source}, ${context.ip}, ${context.userAgent})`
  } catch (error) {
    reportError(error, { area: 'admin', step: 'activity-log', action: input.action })
  }
}
