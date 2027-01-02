// sitemap.xml: the list of pages for search engines (served at /sitemap.xml).
// Each page lists its other language, so Google knows /en and /es are the same
// page.
// - The home page, then Privacy and Policies (FLU-73), whose text is written
//   in Sanity (FLU-105), Classes (FLU-118, its content from FLU-119) and
//   Coaches (FLU-127, its content from FLU-126) and Wellness (FLU-130, its
//   content from FLU-129), then Schedule (FLU-142) and Pricing (FLU-144),
//   which are never empty (without their Sanity entry they show a title, an
//   intro and a Fitco button).
//   Add a new page's path to `paths` once it has its text.
// Tests: sitemap.test.ts
// Docs: node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/01-metadata/sitemap.md
import type { MetadataRoute } from "next";
import { bookingPaths, siteUrl } from "@/lib/site";

// After the language: "" is the home page (/en), "/privacy" is /en/privacy.
const paths = [
  "",
  "/privacy",
  "/policies",
  "/classes",
  "/coaches",
  "/wellness",
  bookingPaths.schedule,
  bookingPaths.pricing,
];

export default function sitemap(): MetadataRoute.Sitemap {
  return paths.flatMap((path) => {
    const languages = {
      en: `${siteUrl}/en${path}`,
      es: `${siteUrl}/es${path}`,
    };
    return [
      { url: languages.en, alternates: { languages } },
      { url: languages.es, alternates: { languages } },
    ];
  });
}
