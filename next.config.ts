import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // next/image only loads photos from other websites listed here: Sanity's
  // image server, for the photos the owner uploads in the Studio. Only our
  // project's photos (SANITY_PROJECT_ID, from .env.local and Vercel).
  // No "search" rule, so any query is allowed: the links end in Sanity's
  // crop and size instructions (?rect=…&w=1200&h=1200, src/lib/sanity/image.ts).
  // Docs: node_modules/next/dist/docs/01-app/03-api-reference/02-components/image.md
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "cdn.sanity.io",
        pathname: `/images/${process.env.SANITY_PROJECT_ID}/**`,
      },
    ],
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
