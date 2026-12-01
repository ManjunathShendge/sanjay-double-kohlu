import type { MetadataRoute } from 'next'

const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'

// Static pages only for now. Product and category URLs are added here once
// the catalog feature exposes a query for them.
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: baseUrl,
      changeFrequency: 'daily',
      priority: 1,
    },
  ]
}
