import 'server-only'

import { cache } from 'react'
import { redirect } from 'next/navigation'
import { connection } from 'next/server'
import { getServerAuth, isCustomerAuthConfigured } from '@/lib/auth/server'
import { safeReturnTo } from '../model'
import { mobileContext } from '@/lib/mobile-context'

// React cache deduplicates only within this render; never put private sessions in use cache.
export const getCurrentCustomer = cache(async () => {
  const mobile = mobileContext.getStore()
  if (mobile) return mobile.customer
  // Request time only: Supabase checks the token's expiry against the clock, which a
  // prerender or runtime prefetch must not do.
  await connection()
  if (!isCustomerAuthConfigured()) return null
  const auth = await getServerAuth()
  // Validate with Supabase Auth; never authorize from unverified cookie contents.
  const { data: { user }, error } = await auth.auth.getUser()
  if (error || !user) return null
  return { id: user.id,
    name: typeof user.user_metadata.full_name === 'string' ? user.user_metadata.full_name : 'Customer',
    email: user.email ?? '', emailVerified: Boolean(user.email_confirmed_at), createdAt: user.created_at,
    signInMethod: user.app_metadata.provider === 'google' ? 'Google' : 'Email and password' }
})

/** Call this inside each protected page, query or mutation; a layout check alone is insufficient. */
export async function requireCustomer(returnTo = '/account') {
  const customer = await getCurrentCustomer()
  if (!customer) redirect(`/login?returnTo=${encodeURIComponent(safeReturnTo(returnTo))}`)
  return customer
}
