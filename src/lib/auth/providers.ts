import 'server-only'

import { cacheLife } from 'next/cache'

import { getAuthConfig } from './config'

/**
 * Whether Google sign-in is switched on in the Supabase dashboard, so the button only
 * shows when it will work. Cached; a change in the dashboard shows within the hour.
 */
export async function isGoogleSignInEnabled(): Promise<boolean> {
  'use cache'
  cacheLife('hours')
  const config = getAuthConfig()
  if (!config.ready) return false
  try {
    const response = await fetch(`${config.url}/auth/v1/settings`, { headers: { apikey: config.key } })
    if (!response.ok) return false
    const settings = (await response.json()) as { external?: { google?: boolean } }
    return settings.external?.google === true
  } catch {
    return false
  }
}
