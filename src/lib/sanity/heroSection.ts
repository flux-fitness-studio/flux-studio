// getHeroSection: the hero's words from Sanity (FLU-141), in one language:
// the hook (the page's main heading) and the button's words. The page passes them to <Hero text={...} />.
// - Returns null until the heroSection entry is published. The page then
//   uses the same words from the dictionaries, so the homepage always has
//   its heading (unlike the other sections, which are left out).
// Tests: heroSection.test.ts
// Docs: node_modules/next/dist/docs/01-app/01-getting-started/09-revalidating.md
import { cacheLife } from "next/cache";
import { sanityClient } from "./client";

// What the Hero shows. The dictionary's hero text has the same names, so
// either can be passed to the Hero.
export type HeroText = {
  title: string;
  book: string;
};

// The question to Sanity, in GROQ: the one heroSection entry (structure.ts
// gives it this id), or null if it isn't published, with only these fields.
const heroQuery = `*[_id == "heroSection"][0] {
  titleEn, buttonEn, titleEs, buttonEs
}`;

// The answer the way Sanity sends it.
type HeroAnswer = {
  titleEn: string;
  buttonEn: string;
  titleEs: string;
  buttonEs: string;
} | null;

// "es" gives Spanish; anything else gives English.
export async function getHeroSection(locale: string): Promise<HeroText | null> {
  // Saved and reused like getFaq: see the comment there (faq.ts).
  "use cache";
  cacheLife("minutes");

  const entry = await sanityClient.fetch<HeroAnswer>(heroQuery);
  if (!entry) return null;

  const spanish = locale === "es";
  return {
    title: spanish ? entry.titleEs : entry.titleEn,
    book: spanish ? entry.buttonEs : entry.buttonEn,
  };
}
