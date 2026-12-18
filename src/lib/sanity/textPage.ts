// getTextPage: a whole text page from Sanity (FLU-73), in one language: the
// Privacy notice (privacyPage) or the Studio policies (policiesPage). Both are
// filled in the Studio with the same form (FLU-105, studio/schemaTypes/
// privacyPage.ts and policiesPage.ts). The pages show it with TextPage.
// Docs: node_modules/next/dist/docs/01-app/01-getting-started/09-revalidating.md
import { cacheLife } from "next/cache";
import type { PortableTextBlock } from "@portabletext/react";
import { sanityClient } from "./client";

// Which page: each has one entry, saved under this id (studio/structure.ts).
export type TextPageId = "privacyPage" | "policiesPage";

// What a text page needs from Sanity.
export type TextPageContent = {
  title: string;
  body: PortableTextBlock[]; // rich text (Portable Text), shown by RichText
  lastUpdated: string; // a date, "2026-12-17"
};

// The question to Sanity, in GROQ:
//   *[_id == $id][0]  the one entry with that id ($id is filled in safely by
//                     the client), or null if it isn't published
//   { ... }           only these fields, in both languages
const textPageQuery = `*[_id == $id][0] { titleEn, titleEs, bodyEn, bodyEs, lastUpdated }`;

// The entry the way Sanity sends it. Any field can be missing: the Studio
// requires them all (FLU-105), but text can reach Sanity without the Studio.
type TextPageEntry = {
  titleEn?: string;
  titleEs?: string;
  bodyEn?: PortableTextBlock[];
  bodyEs?: PortableTextBlock[];
  lastUpdated?: string;
};

// Is this a real day, written "2026-12-17"? (Not "2026-02-30": JavaScript
// would quietly turn that into 2 March, so the date is written back and
// compared.)
function isDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const date = new Date(`${value}T00:00:00Z`);
  return !isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

// "es" gives Spanish; anything else gives English.
// Returns null if the entry isn't published yet, or if the asked-for
// language has no title or text, or the date is missing or broken: the page
// then shows "page not found", never a crash or a blank page.
export async function getTextPage(
  id: TextPageId,
  locale: string,
): Promise<TextPageContent | null> {
  // Saved and reused like getFaq: see the comment there (faq.ts).
  "use cache";
  cacheLife("minutes");

  const entry = await sanityClient.fetch<TextPageEntry | null>(textPageQuery, {
    id,
  });
  if (!entry) return null;

  const spanish = locale === "es";
  const title = spanish ? entry.titleEs : entry.titleEn;
  const body = spanish ? entry.bodyEs : entry.bodyEn;
  const { lastUpdated } = entry;
  if (typeof title !== "string" || !title.trim()) return null;
  if (!Array.isArray(body) || body.length === 0) return null;
  if (!isDate(lastUpdated)) return null;
  return { title, body, lastUpdated };
}
