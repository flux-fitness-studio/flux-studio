// getClasses: the Classes section's title, intro and class cards from Sanity,
// in one language. The page passes them to <Classes content={...} />.
// Docs: node_modules/next/dist/docs/01-app/01-getting-started/09-revalidating.md
import { cacheLife } from "next/cache";
import { sanityClient } from "./client";
import { squarePhotoUrl, type SanityPhoto } from "./image";

// What the Classes section needs.
export type ClassesContent = {
  title: string;
  intro: string;
  // One card per photo (each class has 1–2 photos in the Studio).
  cards: ClassCard[];
};

export type ClassCard = {
  // The class name, as typed in the Studio. Never translated.
  name: string;
  // A square photo link (image.ts), cut around the hotspot.
  src: string;
  alt: string;
};

// The question to Sanity, in GROQ. One question that asks for two things:
//   "section": *[_id == "classesSection"][0]  the one Classes heading
//                                             (structure.ts gives it this
//                                             id), or null if it isn't
//                                             published
//   "classes": *[_type == "class"]            every published class
//              | order(order asc)             sorted by the Order field
//   { ... }                                   only these fields
const classesQuery = `{
  "section": *[_id == "classesSection"][0] {
    titleEn, introEn, titleEs, introEs
  },
  "classes": *[_type == "class"] | order(order asc) {
    name,
    photos[] { asset, hotspot, crop, altEn, altEs }
  }
}`;

// The answer the way Sanity sends it.
type ClassesAnswer = {
  section: {
    titleEn: string;
    introEn: string;
    titleEs: string;
    introEs: string;
  } | null;
  classes: {
    name: string;
    photos: (SanityPhoto & { altEn: string; altEs: string })[];
  }[];
};

// "es" gives Spanish; anything else gives English.
// Returns null if the Classes section heading isn't published yet.
export async function getClasses(
  locale: string,
): Promise<ClassesContent | null> {
  // Saved and reused like getFaq: see the comment there (faq.ts).
  "use cache";
  cacheLife("minutes");

  const { section, classes } =
    await sanityClient.fetch<ClassesAnswer>(classesQuery);
  if (!section) return null;

  const spanish = locale === "es";
  // First every class's first photo, then every class's second photo, so the
  // same class never shows twice in a row in the slider.
  const mostPhotos = Math.max(0, ...classes.map((c) => c.photos.length));
  const cards: ClassCard[] = [];
  for (let index = 0; index < mostPhotos; index++) {
    for (const { name, photos } of classes) {
      const photo = photos[index];
      if (!photo) continue;
      cards.push({
        name,
        src: squarePhotoUrl(photo),
        alt: spanish ? photo.altEs : photo.altEn,
      });
    }
  }

  return {
    title: spanish ? section.titleEs : section.titleEn,
    intro: spanish ? section.introEs : section.introEn,
    cards,
  };
}
