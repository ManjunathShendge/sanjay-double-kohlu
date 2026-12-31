import 'server-only'

import { cacheLife } from 'next/cache'

import { getAuthConfig } from './config'

/**
 * Sign-in settings from the Supabase dashboard. Cached; a change there shows within the
 * hour. If they cannot be read, Google stays hidden and emails count as unconfirmed.
 */
async function readAuthSettings(): Promise<{ google: boolean; emailConfirmation: boolean }> {
  'use cache'
  cacheLife('hours')
  const closed = { google: false, emailConfirmation: false }
  const config = getAuthConfig()
  if (!config.ready) return closed
  try {
    const response = await fetch(`${config.url}/auth/v1/settings`, { headers: { apikey: config.key } })
    if (!response.ok) return closed
    const settings = (await response.json()) as { external?: { google?: boolean }; mailer_autoconfirm?: boolean }
    return { google: settings.external?.google === true, emailConfirmation: settings.mailer_autoconfirm === false }
  } catch {
    return closed
  }
}

/** Whether Google sign-in is switched on, so the button only shows when it will work. */
export async function isGoogleSignInEnabled(): Promise<boolean> {
  return (await readAuthSettings()).google
}

/**
 * Whether new accounts must click the link in their confirmation email. Without it,
 * Supabase marks every email as confirmed, so a confirmed email proves nothing.
 */
export async function isEmailConfirmationRequired(): Promise<boolean> {
  return (await readAuthSettings()).emailConfirmation
}
