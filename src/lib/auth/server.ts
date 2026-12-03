import 'server-only'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { getAuthConfig } from './config'
export function isCustomerAuthConfigured() { return getAuthConfig().ready }
export async function getServerAuth() {
  const cookieStore = await cookies()
  const config = getAuthConfig()
  if (!config.ready) throw new Error(config.reason)
  return createServerClient(config.url, config.key, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll(values) {
        try { values.forEach(({ name, value, options }) => cookieStore.set(name, value, options)) }
        catch { /* Server Components cannot set cookies; Proxy refreshes them. */ }
      },
    },
  })
}
