// sitemap.xml: the list of pages for search engines (served at /sitemap.xml).
// Each page lists its other language, so Google knows /en and /es are the same
// page. Add policies and privacy here once those pages have their text.
// Docs: node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/01-metadata/sitemap.md
import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const languages = { en: `${siteUrl}/en`, es: `${siteUrl}/es` };
  return [
    { url: `${siteUrl}/en`, alternates: { languages } },
    { url: `${siteUrl}/es`, alternates: { languages } },
  ];
}
