import { getStorefrontCatalog } from '@/features/catalog/server/storefront'
import type { MetadataRoute } from 'next'

import { getPostSlugs, getStorefrontSettings } from '@/features/content/server/queries'

const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'

// Only published catalog records appear in the sitemap.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [{ products: shopProducts, collections: catalogCollections }, { policies }, posts] = await Promise.all([
    getStorefrontCatalog(),
    getStorefrontSettings(),
    getPostSlugs(),
  ])
  return [
    ...policies.map((page) => ({ url: `${baseUrl}/policies/${page.slug}`, changeFrequency: 'yearly' as const, priority: 0.3 })),
    ...['our-story', 'contact', 'faqs', 'locations'].map((slug) => ({ url: `${baseUrl}/pages/${slug}`, changeFrequency: 'monthly' as const, priority: 0.6 })),
    ...shopProducts.filter((p) => !p.seo?.noIndex).map((p) => ({ url: `${baseUrl}/products/${p.slug}`, changeFrequency: 'weekly' as const, priority: 0.8 })),
    { url: `${baseUrl}/blog`, changeFrequency: 'weekly' as const, priority: 0.6 },
    ...posts.map((post) => ({ url: `${baseUrl}/blog/${post.slug}`, changeFrequency: 'monthly' as const, priority: 0.6 })),
    ...catalogCollections.map((c) => ({ url: `${baseUrl}/collections/${c.slug}`, changeFrequency: 'weekly' as const, priority: 0.7 })),
    {
      url: baseUrl,
      changeFrequency: 'daily',
      priority: 1,
    },
    {
      url: `${baseUrl}/collections/all`,
      changeFrequency: 'weekly',
      priority: 0.9,
    },
  ]
}
