import 'server-only'

import { defineQuery } from 'next-sanity'

import { cachedSanity, publishedFetchOptions, type DynamicFetchOptions } from '@/sanity/lib/live'

import type { Branch } from '../branches'

// Editorial content from Sanity: blog, pages, FAQs and site settings.

export const SITE_SETTINGS_QUERY = defineQuery(`
  *[_type == "siteSettings" && _id == "siteSettings"][0]
`)

// Contact details, social links and published policy pages shown in the storefront chrome.
export const STOREFRONT_SETTINGS_QUERY = defineQuery(`{
  "settings": *[_type == "siteSettings" && _id == "siteSettings"][0] {
    announcement, supportEmail, salesEmail, phoneNumbers, whatsappNumber, address, businessHours, fssaiLicence,
    "socialLinks": socialLinks[defined(url)] { platform, url }
  },
  "policies": *[_type == "page" && kind == "policy" && defined(slug.current)] | order(title asc) {
    title, "slug": slug.current
  }
}`)

// Branches in the order set in the Studio. Hours fall back to the store hours in Site settings.
export const LOCATIONS_QUERY = defineQuery(`
  *[_type == "location" && defined(name) && defined(mapsUrl) && count(addresses) > 0] | order(sortOrder asc, name asc) {
    "id": _id, name, "area": coalesce(area, ""), "pincode": coalesce(pincode, ""), addresses, mapsUrl,
    "hours": coalesce(openingHours, *[_type == "siteSettings" && _id == "siteSettings"][0].businessHours),
    "deliveryPoint": deliveryPoint == true, "featured": featured == true
  }
`)

export const POLICY_PAGE_QUERY = defineQuery(`
  *[_type == "page" && kind == "policy" && slug.current == $slug][0] {
    _id, title, "slug": slug.current, body, seo, _updatedAt
  }
`)

export const PAGE_QUERY = defineQuery(`
  *[_type == "page" && slug.current == $slug][0] {
    _id, title, "slug": slug.current, kind, body, seo
  }
`)

export const PAGE_SLUGS_QUERY = defineQuery(`
  *[_type == "page" && defined(slug.current)]{ "slug": slug.current, kind }
`)

export const POSTS_QUERY = defineQuery(`
  *[_type == "post" && defined(slug.current)] | order(publishedAt desc) [$start...$end] {
    _id, title, "slug": slug.current, publishedAt, excerpt, coverImage
  }
`)

export const POST_QUERY = defineQuery(`
  *[_type == "post" && slug.current == $slug][0] {
    _id, title, "slug": slug.current, publishedAt, excerpt, coverImage, body, seo,
    "relatedProducts": relatedProducts[]->{ _id, title, "slug": slug.current, "image": images[0] }
  }
`)

export const POST_SLUGS_QUERY = defineQuery(`
  *[_type == "post" && defined(slug.current)]{ "slug": slug.current }
`)

export const REVIEWS_QUERY = defineQuery(`
  *[_type == "review" && defined(quote) && defined(rating)] | order(reviewedAt desc) [0...12] {
    _id, name, location, rating, quote, reviewedAt, "product": product->title
  }
`)

export const FAQS_QUERY = defineQuery(`
  *[_type == "faq"] | order(topic asc, sortOrder asc) { _id, question, answer, topic }
`)

export async function getSiteSettings(options: DynamicFetchOptions) {
  const { data } = await cachedSanity({ query: SITE_SETTINGS_QUERY, ...options })
  return data
}

export interface StorefrontSettings {
  announcement: string | null
  supportEmail: string | null
  salesEmail: string | null
  phoneNumbers: string[]
  whatsappNumber: string | null
  address: string | null
  businessHours: string | null
  fssaiLicence: string | null
  socialLinks: Array<{ platform: string; url: string }>
  policies: Array<{ title: string; slug: string }>
}

/** Published store details. Empty fields stay empty; the UI hides them instead of showing placeholders. */
export async function getLocations(): Promise<Branch[]> {
  const { data } = await cachedSanity({ query: LOCATIONS_QUERY, ...publishedFetchOptions })
  return data.map((branch) => ({ ...branch, addresses: branch.addresses ?? [], hours: branch.hours?.trim() || null }))
}

export async function getStorefrontSettings(): Promise<StorefrontSettings> {
  const { data } = await cachedSanity({ query: STOREFRONT_SETTINGS_QUERY, ...publishedFetchOptions })
  const settings = data?.settings
  return {
    announcement: settings?.announcement?.trim() || null,
    supportEmail: settings?.supportEmail || null,
    salesEmail: settings?.salesEmail || null,
    phoneNumbers: (settings?.phoneNumbers ?? []).filter((phone): phone is string => Boolean(phone?.trim())),
    whatsappNumber: settings?.whatsappNumber || null,
    address: settings?.address?.trim() || null,
    businessHours: settings?.businessHours?.trim() || null,
    fssaiLicence: settings?.fssaiLicence?.trim() || null,
    socialLinks: (settings?.socialLinks ?? []).flatMap((link) => link.platform && link.url ? [{ platform: link.platform, url: link.url }] : []),
    policies: (data?.policies ?? []).filter((page): page is { title: string; slug: string } =>
      Boolean(page.title && page.slug)),
  }
}

export async function getPolicyPage(slug: string) {
  const { data } = await cachedSanity({ query: POLICY_PAGE_QUERY, params: { slug }, ...publishedFetchOptions })
  return data
}

export async function getPage(slug: string, options: DynamicFetchOptions) {
  const { data } = await cachedSanity({ query: PAGE_QUERY, params: { slug }, ...options })
  return data
}

export async function getPageSlugs() {
  const { data } = await cachedSanity({ query: PAGE_SLUGS_QUERY, ...publishedFetchOptions })
  return data
}

export async function getPosts(options: DynamicFetchOptions, page = 1, pageSize = 12) {
  const start = (page - 1) * pageSize
  const { data } = await cachedSanity({
    query: POSTS_QUERY,
    params: { start, end: start + pageSize },
    ...options,
  })
  return data
}

export async function getPost(slug: string, options: DynamicFetchOptions) {
  const { data } = await cachedSanity({ query: POST_QUERY, params: { slug }, ...options })
  return data
}

export async function getPostSlugs() {
  const { data } = await cachedSanity({ query: POST_SLUGS_QUERY, ...publishedFetchOptions })
  return data
}

/** Published customer reviews, newest first. */
export async function getReviews() {
  const { data } = await cachedSanity({ query: REVIEWS_QUERY, ...publishedFetchOptions })
  return data
}

export async function getFaqs(options: DynamicFetchOptions) {
  const { data } = await cachedSanity({ query: FAQS_QUERY, ...options })
  return data
}
