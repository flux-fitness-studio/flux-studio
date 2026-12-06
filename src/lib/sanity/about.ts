// getAbout: the About section's title, intro and photos from Sanity, in one
// language. The page passes them to <About content={...} />.
// Docs: node_modules/next/dist/docs/01-app/01-getting-started/09-revalidating.md
import { cacheLife } from "next/cache";
import { sanityClient } from "./client";
import { squarePhotoUrl, type SanityPhoto } from "./image";

// What the About section needs.
export type AboutContent = {
  title: string;
  intro: string;
  // The photos in the order the owner set (the first shows first). Each src
  // is a square photo link (image.ts).
  photos: { src: string; alt: string }[];
};

// The question to Sanity, in GROQ:
//   *[_id == "aboutSection"][0]  the one About entry (structure.ts gives it
//                                this id), or null if it isn't published
//   { ... }                      only these fields, in both languages
const aboutQuery = `*[_id == "aboutSection"][0] {
  titleEn, introEn, titleEs, introEs,
  photos[] { asset, hotspot, crop, altEn, altEs }
}`;

// The About entry the way Sanity sends it.
type AboutEntry = {
  titleEn: string;
  introEn: string;
  titleEs: string;
  introEs: string;
  photos: (SanityPhoto & { altEn: string; altEs: string })[];
};

// "es" gives Spanish; anything else gives English.
// Returns null if the About entry isn't published yet.
export async function getAbout(locale: string): Promise<AboutContent | null> {
  // Saved and reused like getFaq: see the comment there (faq.ts).
  "use cache";
  cacheLife("minutes");

  const entry = await sanityClient.fetch<AboutEntry | null>(aboutQuery);
  if (!entry) return null;

  const spanish = locale === "es";
  return {
    title: spanish ? entry.titleEs : entry.titleEn,
    intro: spanish ? entry.introEs : entry.introEn,
    photos: entry.photos.map((photo) => ({
      src: squarePhotoUrl(photo),
      alt: spanish ? photo.altEs : photo.altEn,
    })),
  };
}
