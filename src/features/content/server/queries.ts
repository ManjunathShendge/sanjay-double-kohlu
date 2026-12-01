import 'server-only'

import { defineQuery } from 'next-sanity'

import { cachedSanity, publishedFetchOptions, type DynamicFetchOptions } from '@/sanity/lib/live'

// Editorial content from Sanity: blog, pages, FAQs and site settings.

export const SITE_SETTINGS_QUERY = defineQuery(`
  *[_type == "siteSettings" && _id == "siteSettings"][0]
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

export const FAQS_QUERY = defineQuery(`
  *[_type == "faq"] | order(topic asc, sortOrder asc) { _id, question, answer, topic }
`)

export async function getSiteSettings(options: DynamicFetchOptions) {
  const { data } = await cachedSanity({ query: SITE_SETTINGS_QUERY, ...options })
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

export async function getFaqs(options: DynamicFetchOptions) {
  const { data } = await cachedSanity({ query: FAQS_QUERY, ...options })
  return data
}
