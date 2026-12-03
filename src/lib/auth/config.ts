type Environment = Record<string, string | undefined>
export function readAuthConfig(env: Environment) {
  const key = env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim()
  if (!key?.startsWith('sb_publishable_')) return { ready: false as const, reason: 'A Supabase publishable key is required.' }
  try {
    const url = new URL(env.NEXT_PUBLIC_SUPABASE_URL ?? '')
    if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash || url.pathname !== '/') throw new Error()
    return { ready: true as const, url: url.origin, key }
  } catch { return { ready: false as const, reason: 'A valid HTTPS Supabase project origin is required.' } }
}
// Explicit references allow Next.js to inline public configuration in browser bundles.
export function getAuthConfig() {
  return readAuthConfig({ NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY })
}
