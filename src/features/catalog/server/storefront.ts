import 'server-only'

import { defineQuery } from 'next-sanity'
import { client } from '@/sanity/lib/client'
import { isSanityConfigured } from '@/sanity/env'
import { cachedSanity, publishedFetchOptions } from '@/sanity/lib/live'
import { sortByCatalogNumber } from '../model'
import { assertUniqueSkus, mapSanityCollection, mapSanityProduct, type SanityCatalogCollection, type SanityCatalogProduct } from '../sanity-adapter'

const fields = `
  _id, title, titleHindi, "slug": slug.current, shortDescription, intendedUse,
  "collectionIds": coalesce(collections[]._ref, []),
  "gstRatePercent": coalesce(compliance.gstRatePercent, *[_id == "siteSettings"][0].productDefaults.gstRatePercent),
  "image": images[0]{alt, "url": asset->url},
  "images": images[defined(asset)]{alt, "url": asset->url}, seo{metaTitle, metaDescription, noIndex},
  variants[]{sku, label, netQuantity, packType, price, mrp, isActive}
`

// Fail explicitly rather than silently truncate a catalog that outgrows this storefront.
// The current collection UI filters a compact catalog locally; larger catalogs need server pagination.
export const STOREFRONT_CATALOG_QUERY = defineQuery(`{
  "products": *[_type == "product" && defined(slug.current)] | order(title asc) [0...501] {${fields}},
  "collections": *[_type == "collection" && defined(slug.current) && slug.current != "all"]
    | order(sortOrder asc, title asc) [0...201] {
      _id, title, "slug": slug.current, description, showInNavigation, "image": image{alt, "url": asset->url}
    }
}`)
// The most recently added products, for "Newly launched" highlights.
export const NEWEST_PRODUCTS_QUERY = defineQuery(`
  *[_type == "product" && defined(slug.current) && count(variants[isActive == true]) > 0] | order(_createdAt desc) [0...$limit] {${fields}}
`)
export const CART_PRODUCTS_QUERY = defineQuery(`
  *[_type == "product" && defined(slug.current) && count(variants[sku in $skus]) > 0] {${fields}}
`)

export async function getStorefrontCatalog() {
  if (!isSanityConfigured) throw new Error('Configure NEXT_PUBLIC_SANITY_PROJECT_ID to load the catalog.')
  const { data } = await cachedSanity({ query: STOREFRONT_CATALOG_QUERY, ...publishedFetchOptions })
  const result = data as { products: SanityCatalogProduct[]; collections: SanityCatalogCollection[] }
  if (result.products.length > 500 || result.collections.length > 200) {
    throw new Error('Catalog exceeds the storefront capacity. Enable server pagination before adding more content.')
  }
  // Price-list order by catalogue number; the query's A–Z order breaks ties.
  const products = sortByCatalogNumber(result.products.map(mapSanityProduct))
  assertUniqueSkus(products)
  return { products, collections: result.collections.map(mapSanityCollection) }
}

export async function getNewestProducts(limit = 3) {
  if (!isSanityConfigured) return []
  const { data } = await cachedSanity({ query: NEWEST_PRODUCTS_QUERY, params: { limit }, ...publishedFetchOptions })
  return (data as SanityCatalogProduct[]).map(mapSanityProduct)
}

/** Fresh, published prices for cart mutations and checkout. Never uses the CDN or Next cache. */
export async function getFreshCartProducts(skus: string[]) {
  if (!isSanityConfigured) throw new Error('Sanity catalog is not configured.')
  if (!Array.isArray(skus) || skus.length > 100 || skus.some((sku) => typeof sku !== 'string' || !/^[A-Z0-9-]{1,191}$/.test(sku))) {
    throw new Error('Invalid cart SKUs.')
  }
  if (!skus.length) return []
  const documents = await client.withConfig({ useCdn: false, perspective: 'published', stega: false })
    .fetch<SanityCatalogProduct[]>(CART_PRODUCTS_QUERY, { skus: [...new Set(skus)] }, { cache: 'no-store' })
  const products = documents.map(mapSanityProduct)
  assertUniqueSkus(products)
  return products
}
