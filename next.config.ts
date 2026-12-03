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
