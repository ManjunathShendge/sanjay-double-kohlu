import 'server-only'

import { notFound, redirect } from 'next/navigation'

import { recordActivity } from '@/features/activity/server/record'
import { getCurrentCustomer } from '@/features/auth/server/session'
import { isEmailConfirmationRequired } from '@/lib/auth/providers'
import { getDatabase } from '@/lib/database/postgres'

/** Store staff, from ADMIN_EMAILS (comma separated). Empty means nobody can open /admin. */
function adminEmails() {
  return new Set((process.env.ADMIN_EMAILS ?? '').split(',').map((email) => email.trim().toLowerCase()).filter(Boolean))
}

/**
 * Staff are signed in with a listed email they have proven they own. Supabase marks every
 * email as confirmed while confirmation is switched off, so then only a Google sign-in
 * with that verified email counts: nobody can take a staff email by signing up first.
 */
export async function getAdmin() {
  const customer = await getCurrentCustomer()
  if (!customer?.email || !customer.emailVerified || !adminEmails().has(customer.email.toLowerCase())) return null
  if (await isEmailConfirmationRequired()) return customer
  const [google] = await getDatabase()`
    SELECT 1 FROM auth.identities
    WHERE user_id = ${customer.id} AND provider = 'google' AND identity_data->>'email_verified' = 'true'
      AND lower(identity_data->>'email') = ${customer.email.toLowerCase()}`
  return google ? customer : null
}

/** Whether an email is on the staff list, for labelling accounts on the Users screen. */
export function isAdminEmail(email: string | null | undefined) {
  return Boolean(email && adminEmails().has(email.toLowerCase()))
}

/**
 * Call at the top of every admin page (and the Studio). Signed-out visitors go to sign
 * in; signed-in customers who are not staff get a plain 404, so the screen stays hidden.
 * Every visit and every refused attempt is written to the activity log.
 */
export async function requireAdmin(area = 'Admin', returnTo = '/admin') {
  const customer = await getCurrentCustomer()
  if (!customer) redirect(`/login?returnTo=${encodeURIComponent(returnTo)}`)
  const admin = await getAdmin()
  if (!admin) {
    await recordActivity({
      category: 'security', action: 'admin.access_denied', actorType: 'customer', actorId: customer.id, actorEmail: customer.email,
      targetType: 'page', targetId: area, summary: `Refused access to ${area}: not on the staff list`,
    })
    notFound()
  }
  await recordActivity({
    category: 'admin', action: 'admin.viewed', actorType: 'admin', actorId: admin.id, actorEmail: admin.email,
    targetType: 'page', targetId: area, summary: `Opened ${area}`, source: area === 'Studio' ? 'studio' : undefined,
  })
  return admin
}

/**
 * For server actions: the staff member, or null after logging the refused attempt.
 * Pages are not enough on their own, since an action can be called directly.
 */
export async function getAdminForAction(action: string) {
  const admin = await getAdmin()
  if (admin) return admin
  const customer = await getCurrentCustomer()
  await recordActivity({
    category: 'security', action: 'admin.action_denied', actorType: customer ? 'customer' : 'guest', actorId: customer?.id, actorEmail: customer?.email,
    targetType: 'action', targetId: action, summary: `Refused admin action "${action}": ${customer ? 'not on the staff list' : 'not signed in'}`,
  })
  return null
}
