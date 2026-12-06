// The website's connection to Sanity: the database where the Studio saves the
// owner's content. Each section's get function (faq.ts, and later About,
// Classes and Coaches) uses this one connection to ask for its content.
// Server only: the env vars have no NEXT_PUBLIC_ prefix, so visitors' browsers
// never get them.
// Docs: node_modules/@sanity/client/README.md
import { createClient } from "@sanity/client";

export const sanityClient = createClient({
  // Which Sanity project and dataset to read, from .env.local (and Vercel).
  projectId: process.env.SANITY_PROJECT_ID,
  dataset: process.env.SANITY_DATASET,
  // The version of Sanity's API we wrote this against. Always a fixed date,
  // so a future Sanity change can't break the site.
  apiVersion: "2026-12-04",
  // Read from Sanity's fast cached copy (CDN). Published changes reach it within seconds.
  useCdn: true,
  // Only published entries. Drafts never show on the website.
  perspective: "published",
});
