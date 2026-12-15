import 'server-only'

import { defineQuery } from 'next-sanity'

import { client } from '@/sanity/lib/client'
import { cachedSanity, publishedFetchOptions, type DynamicFetchOptions } from '@/sanity/lib/live'

// Catalog reads from Sanity. Stock levels are not here: they come from the
// inventory feature and are matched to variants by SKU.

const variantFields = /* groq */ `
  _key,
  sku,
  netQuantity,
  listedWeightGrams,
  packingCharge,
  packType,
  mrp,
  price,
  shippingWeightGrams,
  isActive
`

const productCardFields = /* groq */ `
  _id,
  title,
  titleHindi,
  variety,
  intendedUse,
  "slug": slug.current,
  kind,
  shortDescription,
  "image": images[0],
  "variants": variants[isActive != false]{ ${variantFields} }
`

// Store-wide product details from Site settings fill any blank product field.
// The store FSSAI number applies to food only.
const declarationFields = /* groq */ `
  "extractionMethod": coalesce(extractionMethod, *[_id == "siteSettings"][0].productDefaults.extractionMethod),
  "storageInstructions": coalesce(storageInstructions, *[_id == "siteSettings"][0].productDefaults.storageInstructions),
  "compliance": {
    "manufacturerName": coalesce(compliance.manufacturerName, *[_id == "siteSettings"][0].productDefaults.manufacturerName),
    "manufacturerAddress": coalesce(compliance.manufacturerAddress, *[_id == "siteSettings"][0].productDefaults.manufacturerAddress),
    "countryOfOrigin": coalesce(compliance.countryOfOrigin, *[_id == "siteSettings"][0].productDefaults.countryOfOrigin),
    "fssaiLicenseNumber": select(intendedUse == "food" => coalesce(compliance.fssaiLicenseNumber, *[_id == "siteSettings"][0].fssaiLicence)),
    "hsnCode": coalesce(compliance.hsnCode, *[_id == "siteSettings"][0].productDefaults.hsnCode),
    "gstRatePercent": coalesce(compliance.gstRatePercent, *[_id == "siteSettings"][0].productDefaults.gstRatePercent),
    "shelfLifeMonths": coalesce(compliance.shelfLifeMonths, *[_id == "siteSettings"][0].productDefaults.shelfLifeMonths),
    "consumerCare": coalesce(compliance.consumerCare, *[_id == "siteSettings"][0].productDefaults.consumerCare)
  }
`

export const COLLECTIONS_QUERY = defineQuery(`
  *[_type == "collection" && defined(slug.current)] | order(sortOrder asc, title asc) {
    _id, title, "slug": slug.current, kind, description, image
  }
`)

export const COLLECTION_WITH_PRODUCTS_QUERY = defineQuery(`
  *[_type == "collection" && slug.current == $slug][0] {
    _id, title, "slug": slug.current, kind, description, image, seo,
    "products": *[_type == "product" && references(^._id)] | order(title asc) { ${productCardFields} }
  }
`)

export const PRODUCT_QUERY = defineQuery(`
  *[_type == "product" && slug.current == $slug][0] {
    _id,
    title,
    titleHindi,
    variety,
    intendedUse,
    "slug": slug.current,
    kind,
    shortDescription,
    description,
    images,
    highlights,
    ingredients,
    usageInstructions,
    certifications,
    ${declarationFields},
    seo,
    "collections": collections[]->{ title, "slug": slug.current, kind },
    "variants": variants[isActive != false]{ ${variantFields}, barcode },
    "bundleItems": bundleItems[]{ _key, quantity, sku, "product": product->{ title, "slug": slug.current } }
  }
`)

export const PRODUCT_SLUGS_QUERY = defineQuery(`
  *[_type == "product" && defined(slug.current)]{ "slug": slug.current }
`)

const CHECKOUT_VARIANTS_QUERY = defineQuery(`
  *[_type == "product" && count(variants[sku in $skus]) > 0] {
    _id,
    title,
    kind,
    "gstRatePercent": coalesce(compliance.gstRatePercent, *[_id == "siteSettings"][0].productDefaults.gstRatePercent),
    "hsnCode": coalesce(compliance.hsnCode, *[_id == "siteSettings"][0].productDefaults.hsnCode),
    "variants": variants[sku in $skus]{ ${variantFields} },
    "bundleItems": bundleItems[]{ sku, quantity }
  }
`)

export async function getCollections(options: DynamicFetchOptions) {
  const { data } = await cachedSanity({ query: COLLECTIONS_QUERY, ...options })
  return data
}

export async function getCollectionWithProducts(slug: string, options: DynamicFetchOptions) {
  const { data } = await cachedSanity({
    query: COLLECTION_WITH_PRODUCTS_QUERY,
    params: { slug },
    ...options,
  })
  return data
}

export async function getProduct(slug: string, options: DynamicFetchOptions) {
  const { data } = await cachedSanity({ query: PRODUCT_QUERY, params: { slug }, ...options })
  return data
}

/** For generateStaticParams and the sitemap. Always reads published content. */
export async function getProductSlugs() {
  const { data } = await cachedSanity({ query: PRODUCT_SLUGS_QUERY, ...publishedFetchOptions })
  return data
}

/**
 * Prices for checkout. Deliberately uncached and read from the live API, not the
 * CDN, so an order is always priced with the latest published values. Never
 * trust prices sent from the browser.
 */
export async function getVariantsForCheckout(skus: string[]) {
  if (skus.length === 0) return []
  return client
    .withConfig({ useCdn: false, perspective: 'published', stega: false })
    .fetch(CHECKOUT_VARIANTS_QUERY, { skus })
}
