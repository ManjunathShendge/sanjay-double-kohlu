import 'server-only'

import { notFound, redirect } from 'next/navigation'

import { getCurrentCustomer } from '@/features/auth/server/session'

/** Store staff, from ADMIN_EMAILS (comma separated). Empty means nobody can open /admin. */
function adminEmails() {
  return new Set((process.env.ADMIN_EMAILS ?? '').split(',').map((email) => email.trim().toLowerCase()).filter(Boolean))
}

export async function getAdmin() {
  const customer = await getCurrentCustomer()
  if (!customer?.email || !customer.emailVerified) return null
  return adminEmails().has(customer.email.toLowerCase()) ? customer : null
}

/**
 * Call at the top of every admin page and action. Signed-out visitors go to sign in;
 * signed-in customers who are not staff get a plain 404, so the screen stays hidden.
 */
export async function requireAdmin() {
  const customer = await getCurrentCustomer()
  if (!customer) redirect('/login?returnTo=/admin')
  const admin = await getAdmin()
  if (!admin) notFound()
  return admin
}
