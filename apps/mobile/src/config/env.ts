// Expo only inlines explicit process.env.EXPO_PUBLIC_* property references.
// Never spread process.env or import the Next.js environment into the native app.
const projectId = process.env.EXPO_PUBLIC_SANITY_PROJECT_ID?.trim();
const dataset = process.env.EXPO_PUBLIC_SANITY_DATASET?.trim() || 'production';
const apiVersion = process.env.EXPO_PUBLIC_SANITY_API_VERSION?.trim() || '2026-02-27';
const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim();
const supabaseKey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();

function isHttpsOrigin(value: string | undefined): value is string {
  try {
    const url = new URL(value ?? '');
    return url.protocol === 'https:' && !url.username && !url.password &&
      !url.search && !url.hash && url.pathname === '/';
  } catch {
    return false;
  }
}

export const env = {
  apiUrl: (() => {
    const value = process.env.EXPO_PUBLIC_API_URL?.trim();
    try {
      const url = new URL(value ?? '');
      if ((url.protocol === 'https:' || (__DEV__ && url.protocol === 'http:')) && !url.username && !url.password && !url.search && !url.hash && url.pathname === '/') return url.origin;
    } catch { /* Configuration is surfaced by the screen retry state. */ }
    return null;
  })(),
  sanity: projectId && /^[a-z0-9]+$/.test(projectId) &&
    /^[a-z0-9_-]+$/.test(dataset) && /^\d{4}-\d{2}-\d{2}$/.test(apiVersion)
    ? { projectId, dataset, apiVersion }
    : null,
  supabase: isHttpsOrigin(supabaseUrl) && supabaseKey?.startsWith('sb_publishable_')
    ? { url: supabaseUrl, publishableKey: supabaseKey }
    : null,
} as const;
