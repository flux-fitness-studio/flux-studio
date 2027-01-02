// getHeroSection: the hero's words from Sanity (FLU-141), in one language:
// the motto on the video, the hook line, the page's main heading, the
// paragraph and the two buttons' words. The page passes them to
// <Hero text={...} />.
// - Returns null until the heroSection entry is published. The page then
//   uses the same words from the dictionaries, so the homepage always has
//   its heading (unlike the other sections, which are left out).
// Tests: heroSection.test.ts
// Docs: node_modules/next/dist/docs/01-app/01-getting-started/09-revalidating.md
import { cacheLife } from "next/cache";
import { sanityClient } from "./client";

// What the Hero shows. The dictionary's hero text has the same names, so
// either can be passed to the Hero.
// motto: its two lines.
export type HeroText = {
  motto: string[];
  hook: string;
  title: string;
  body: string;
  book: string;
  prices: string;
};

// The question to Sanity, in GROQ: the one heroSection entry (structure.ts
// gives it this id), or null if it isn't published, with only these fields.
const heroQuery = `*[_id == "heroSection"][0] {
  motto1En, motto2En, hookEn, titleEn, bodyEn, bookEn, pricesEn,
  motto1Es, motto2Es, hookEs, titleEs, bodyEs, bookEs, pricesEs
}`;

type Fields =
  "motto1" | "motto2" | "hook" | "title" | "body" | "book" | "prices";
// The answer the way Sanity sends it.
type HeroAnswer = Record<`${Fields}${"En" | "Es"}`, string> | null;

// "es" gives Spanish; anything else gives English.
export async function getHeroSection(locale: string): Promise<HeroText | null> {
  // Saved and reused like getFaq: see the comment there (faq.ts).
  "use cache";
  cacheLife("minutes");

  const entry = await sanityClient.fetch<HeroAnswer>(heroQuery);
  if (!entry) return null;

  const lang = locale === "es" ? "Es" : "En";
  const pick = (name: Fields) => entry[`${name}${lang}`];
  return {
    motto: [pick("motto1"), pick("motto2")],
    hook: pick("hook"),
    title: pick("title"),
    body: pick("body"),
    book: pick("book"),
    prices: pick("prices"),
  };
}
