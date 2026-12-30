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
  // Shortcuts Charlotte can share for her Wellness page (FLU-130):
  // /feral-flow and /en/feral-flow → /en/wellness, /es/feral-flow →
  // /es/wellness. Temporary (307), so browsers don't remember them and the
  // address can change later. They're checked before src/proxy.ts runs.
  // Tests: next.config.test.ts
  // Docs: node_modules/next/dist/docs/01-app/03-api-reference/05-config/01-next-config-js/redirects.md
  async redirects() {
    return [
      { source: "/feral-flow", destination: "/en/wellness", permanent: false },
      {
        source: "/en/feral-flow",
        destination: "/en/wellness",
        permanent: false,
      },
      {
        source: "/es/feral-flow",
        destination: "/es/wellness",
        permanent: false,
      },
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
