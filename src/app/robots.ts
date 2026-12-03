// robots.txt: the rules for search engine and AI crawlers (served at /robots.txt).
// Everyone may read every page, and here's where the list of pages is.
// Docs: node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/01-metadata/robots.md
import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
