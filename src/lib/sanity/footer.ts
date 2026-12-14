// getFooter: the footer's description from Sanity (FLU-79), in one language.
// The layout passes it to <Footer description={...} />.
// Docs: node_modules/next/dist/docs/01-app/01-getting-started/09-revalidating.md
import { cacheLife } from "next/cache";
import { sanityClient } from "./client";

// What the Footer needs from Sanity.
export type FooterContent = {
  description: string;
};

// The question to Sanity, in GROQ:
//   *[_id == "footer"][0]  the one Footer entry (structure.ts gives it this
//                          id), or null if it isn't published
//   { ... }                only these fields, in both languages
const footerQuery = `*[_id == "footer"][0] { descriptionEn, descriptionEs }`;

// The Footer entry the way Sanity sends it.
type FooterEntry = {
  descriptionEn: string;
  descriptionEs: string;
};

// "es" gives Spanish; anything else gives English.
// Returns null if the Footer entry isn't published yet.
export async function getFooter(locale: string): Promise<FooterContent | null> {
  // Saved and reused like getFaq: see the comment there (faq.ts).
  "use cache";
  cacheLife("minutes");

  const entry = await sanityClient.fetch<FooterEntry | null>(footerQuery);
  if (!entry) return null;

  return {
    description: locale === "es" ? entry.descriptionEs : entry.descriptionEn,
  };
}
