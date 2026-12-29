import type { NextConfig } from "next";
import { sanity } from "next-sanity/live/cache-life";

const nextConfig: NextConfig = {
  /* config options here */
  // Hides the Next.js "N" badge shown in the corner during `next dev`.
  devIndicators: false,
  images: {
    remotePatterns: [{ protocol: 'https', hostname: 'cdn.sanity.io', pathname: '/images/**' }],
  },
  cacheComponents: true,
  partialPrefetching: true,
  // Sanity Live and the Sanity webhook invalidate cached content on publish,
  // while cachedSanity adds a timed fallback for missed publish events.
  cacheLife: { default: sanity },
  // The domain used to be a Shopify store. These keep its links (search results, bookmarks,
  // old shares) landing on the matching page instead of a 404. Renamed collections are
  // redirected in src/proxy.ts, which runs before these on Netlify.
  async redirects() {
    return [
      { source: "/collections/:collection/products/:product", destination: "/products/:product", permanent: true },
      { source: "/collections", destination: "/collections/all", permanent: true },
      { source: "/products", destination: "/collections/all", permanent: true },
      { source: "/search", destination: "/collections/all", permanent: true },
      { source: "/blogs/:blog/tagged/:tag", destination: "/blog", permanent: true },
      { source: "/blogs/:blog/:post", destination: "/blog/:post", permanent: true },
      { source: "/blogs/:blog", destination: "/blog", permanent: true },
      { source: "/account/login", destination: "/login", permanent: true },
      { source: "/account/register", destination: "/register", permanent: true },
      { source: "/pages/about-us", destination: "/pages/our-story", permanent: true },
      { source: "/pages/about", destination: "/pages/our-story", permanent: true },
      { source: "/pages/faq", destination: "/pages/faqs", permanent: true },
      { source: "/pages/contact-us", destination: "/pages/contact", permanent: true },
      { source: "/pages/store-locator", destination: "/pages/locations", permanent: true },
      { source: "/policies/contact-information", destination: "/pages/contact", permanent: true },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
