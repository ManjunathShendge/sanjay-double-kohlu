// Sanity connection settings. NEXT_PUBLIC_ values are inlined at build time,
// so they are safe to read from both the Studio (browser) and the server.

// False until a real project is set. The storefront then skips Sanity Live and
// the Studio shows a setup notice, so the site still builds and runs.
export const isSanityConfigured = Boolean(process.env.NEXT_PUBLIC_SANITY_PROJECT_ID)

// The fallback only satisfies the client's format check; nothing is fetched with it.
export const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || 'not-configured'

export const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET || 'production'

// Pin the API version so Sanity API changes never alter query results unexpectedly.
export const apiVersion = process.env.NEXT_PUBLIC_SANITY_API_VERSION || '2026-02-27'

// Where the embedded Studio is mounted. Must match src/app/studio.
export const studioUrl = '/studio'
