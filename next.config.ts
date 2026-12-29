import type { NextConfig } from "next";
import { sanity } from "next-sanity/live/cache-life";

// Old Shopify collection handles (from the Shopify admin list) and where each now lives.
// Handles that match a new collection exactly need no entry.
const SHOPIFY_COLLECTIONS: Record<string, string> = {
  frontpage: "/",
  "home-page": "/",
  "wooden-cold-press-oils": "/collections/wooden-cold-pressed-oils",
  "fruit-plant-oils": "/collections/specialty-oils",
  "seed-oils": "/collections/specialty-oils",
  "nut-oils": "/collections/specialty-oils",
  "ayurvedic-oils": "/collections/all",
  "sunflower-refined-oil": "/collections/refined-oils",
  "soyabean-refined": "/collections/refined-oils",
  "groundnut-refined-oil": "/collections/refined-oils",
  "cream-ghee": "/collections/desi-ghee",
  "buffalo-ghee": "/collections/desi-ghee",
  "desi-cow-ghee": "/collections/desi-ghee",
  "a2-cow-ghee": "/collections/desi-ghee",
  "bilona-ghee": "/collections/desi-ghee",
  // The spices range is not in the shop yet.
  ...Object.fromEntries(
    ["sambhar-masala", "peri-peri-masala", "lal-mirch-powder", "kitchen-king-masala", "kashmiri-lal-mirch-powder", "jeera-sabut",
      "haldi-powder", "garam-masala", "dhaniya-powder", "chana-masala", "chaat-masala"].map((handle) => [handle, "/collections/all"]),
  ),
};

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
  // old shares) landing on the matching page instead of a 404.
  async redirects() {
    return [
      { source: "/collections/:collection/products/:product", destination: "/products/:product", permanent: true },
      ...Object.entries(SHOPIFY_COLLECTIONS).map(([handle, destination]) => ({ source: `/collections/${handle}`, destination, permanent: true })),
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
