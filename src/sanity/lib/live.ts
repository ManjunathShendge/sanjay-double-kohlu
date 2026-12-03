import 'server-only'

import { cookies, draftMode } from 'next/headers'
import { cacheLife } from 'next/cache'
import {
  defineLive,
  resolvePerspectiveFromCookies,
  type LivePerspective,
  type StrictDefinedFetchType,
} from 'next-sanity/live'

import { client } from './client'

// Read-only (Viewer) token. Only needed to preview drafts. Published content works without it.
const token = process.env.SANITY_API_READ_TOKEN

export const { sanityFetch, SanityLive } = defineLive({
  client,
  serverToken: token,
  browserToken: token,
  // Forces every fetch to pass perspective and stega explicitly, so draft
  // content can never leak into a cached published page by accident.
  strict: true,
})

/**
 * Added to every cached Sanity read. The Sanity webhook at
 * src/app/api/webhooks/sanity revalidates it on every publish, so content
 * refreshes even when no visitor is online to receive a Sanity Live event.
 */
export const SANITY_CONTENT_TAG = 'sanity-content'

/**
 * The app's single 'use cache' boundary for Sanity reads. sanityFetch tags the
 * cache entry with the documents it read, and Sanity Live invalidates those tags
 * when an editor publishes a change.
 */
export const cachedSanity: StrictDefinedFetchType = async (options) => {
  'use cache'
  // Publish events refresh immediately; periodic revalidation covers missing webhooks or missed events.
  // stale must be at least 5 minutes: Next keeps shorter-lived entries out of the instant
  // App Shell, which makes every navigation wait for the catalog.
  cacheLife({ stale: 300, revalidate: 60, expire: 3600 })
  return sanityFetch({ ...options, tags: [SANITY_CONTENT_TAG, ...(options.tags ?? [])] })
}

export interface DynamicFetchOptions {
  perspective: LivePerspective
  stega: boolean
}

/** Published options for build-time reads: generateStaticParams, sitemap, metadata. */
export const publishedFetchOptions = { perspective: 'published', stega: false } as const

/**
 * Resolves draft-mode options at request time. Call this outside any
 * 'use cache' boundary, then pass the result into cached components.
 */
export async function getDynamicFetchOptions(): Promise<DynamicFetchOptions> {
  const { isEnabled: isDraftMode } = await draftMode()
  if (!isDraftMode) {
    return { perspective: 'published', stega: false }
  }

  const jar = await cookies()
  const perspective = await resolvePerspectiveFromCookies({ cookies: jar })
  return { perspective: perspective ?? 'drafts', stega: true }
}
