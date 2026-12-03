import type { MetadataRoute } from 'next'

const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'

export default function robots(): MetadataRoute.Robots {
  // Before launch the whole site is closed to crawlers; set NEXT_PUBLIC_SITE_LIVE=true to open it.
  if (process.env.NEXT_PUBLIC_SITE_LIVE !== 'true') return { rules: { userAgent: '*', disallow: '/' } }
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/admin', '/studio', '/api', '/account', '/login', '/register', '/cart', '/checkout'],
    },
    sitemap: `${baseUrl}/sitemap.xml`,
  }
}
