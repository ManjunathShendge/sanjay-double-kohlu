import type { NextConfig } from "next";
import { sanity } from "next-sanity/live/cache-life";

const nextConfig: NextConfig = {
  /* config options here */
  // Hides the Next.js "N" badge shown in the corner during `next dev`.
  devIndicators: false,
  cacheComponents: true,
  partialPrefetching: true,
  // Sanity Live and the Sanity webhook invalidate cached content on publish,
  // so the default time-based revalidation is turned off.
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
