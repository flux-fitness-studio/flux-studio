// getCoaches: the Coaches section's title, intro and coaches from Sanity, in
// one language. The page passes them to <Coaches content={...} />.
// Docs: node_modules/next/dist/docs/01-app/01-getting-started/09-revalidating.md
import { cacheLife } from "next/cache";
import { sanityClient } from "./client";
import { squarePhotoUrl, type SanityPhoto } from "./image";

// What the Coaches section needs.
export type CoachesContent = {
  title: string;
  intro: string;
  // The coaches in the Order set in the Studio (1 first). Each src is a
  // square photo link (image.ts); the card makes it round.
  coaches: Coach[];
};

export type Coach = {
  name: string;
  src: string;
  alt: string;
  // The class names, as ticked in the Studio. Never translated.
  classes: string[];
};

// The question to Sanity, in GROQ. One question that asks for two things:
//   "section": *[_id == "coachesSection"][0]  the one Coaches heading
//                                             (structure.ts gives it this
//                                             id), or null if it isn't
//                                             published
//   "coaches": *[_type == "coach"]            every published coach
//              | order(order asc)             sorted by the Order field
//   { ... }                                   only these fields
const coachesQuery = `{
  "section": *[_id == "coachesSection"][0] {
    titleEn, introEn, titleEs, introEs
  },
  "coaches": *[_type == "coach"] | order(order asc) {
    name, classes,
    portrait { asset, hotspot, crop, altEn, altEs }
  }
}`;

// The answer the way Sanity sends it.
type CoachesAnswer = {
  section: {
    titleEn: string;
    introEn: string;
    titleEs: string;
    introEs: string;
  } | null;
  coaches: {
    name: string;
    classes: string[];
    portrait: SanityPhoto & { altEn: string; altEs: string };
  }[];
};

// "es" gives Spanish; anything else gives English.
// Returns null if the Coaches section heading isn't published yet.
export async function getCoaches(
  locale: string,
): Promise<CoachesContent | null> {
  // Saved and reused like getFaq: see the comment there (faq.ts).
  "use cache";
  cacheLife("minutes");

  const { section, coaches } =
    await sanityClient.fetch<CoachesAnswer>(coachesQuery);
  if (!section) return null;

  const spanish = locale === "es";
  return {
    title: spanish ? section.titleEs : section.titleEn,
    intro: spanish ? section.introEs : section.introEn,
    coaches: coaches.map((coach) => ({
      name: coach.name,
      src: squarePhotoUrl(coach.portrait),
      alt: spanish ? coach.portrait.altEs : coach.portrait.altEn,
      classes: coach.classes,
    })),
  };
}
