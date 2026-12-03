import { getStorefrontCatalog } from '@/features/catalog/server/storefront'
import type { MetadataRoute } from 'next'

const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'

// Only published catalog records appear in the sitemap.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { products: shopProducts, collections: catalogCollections } = await getStorefrontCatalog()
  return [
    ...['our-story', 'contact', 'faqs'].map((slug) => ({ url: `${baseUrl}/pages/${slug}`, changeFrequency: 'monthly' as const, priority: 0.6 })),
    ...shopProducts.filter((p) => !p.seo?.noIndex).map((p) => ({ url: `${baseUrl}/products/${p.slug}`, changeFrequency: 'weekly' as const, priority: 0.8 })),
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
