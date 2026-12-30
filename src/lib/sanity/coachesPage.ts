// getCoachesPage: the Coaches page's content from Sanity (FLU-127), in one
// language. The page passes it to CoachDirectory.
// - The page's title (h1) and intro: the coachesPage entry (FLU-126)
// - Every coach, the head coach first, then the Studio's Order
//   (coachOrder.ts): name, classes, photo, the bio and fun fact FLU-126
//   adds, and whether they're the head coach
// - Two photo links per coach, both cut around the hotspot: 4:5 for the
//   cards and the pop-up on desktop (portraitPhotoUrl), 4:3 for the pop-up
//   on phones (landscapePhotoUrl), so neither gets trimmed a second time.
// - shareImage: the first coach's photo (the head coach when there is one)
//   at 1200 × 630, the picture when the link is shared (FLU-137). None if
//   no coach is ready, so the link shows the Home page's hero instead.
// - Returns null until the coachesPage entry is published, so the page is
//   "not found" instead of empty (like the Classes page). Until FLU-126 is
//   in the Studio, Sanity has no coachesPage, so the page stays "not found".
// - A coach without a name, a photo or alt text in this language is left
//   out, so the page never shows a broken card. The bio and fun fact are
//   optional: a missing one is just left out of the pop-up, never filled in
//   from the other language (the page stays in one language).
// Tests: coachesPage.test.ts
// Docs: node_modules/next/dist/docs/01-app/01-getting-started/09-revalidating.md
import { cacheLife } from "next/cache";
import { sanityClient } from "./client";
import { coachOrder } from "./coachOrder";
import {
  landscapePhotoUrl,
  portraitPhotoUrl,
  sharePhotoUrl,
  type SanityPhoto,
} from "./image";

export type CoachesPageContent = {
  title: string;
  intro: string;
  coaches: CoachProfile[];
  // The first coach's photo at 1200 × 630, for shared links (FLU-137).
  shareImage?: { src: string; alt: string };
};

// One coach, in one language.
export type CoachProfile = {
  // Sanity's own id for the coach (_id): unique even if two coaches share a
  // name, so the page uses it to tell the cards apart (React's key).
  id: string;
  // As typed in the Studio. Never translated (translate="no" on the page).
  name: string;
  // The class names, as ticked in the Studio. Never translated.
  classes: string[];
  // The same photo cut two ways, with one alt text.
  photo: { portrait: string; landscape: string; alt: string };
  bio?: string;
  funFact?: string;
  // The Studio's Head coach switch: a "Head coach" label on their card and
  // pop-up.
  headCoach: boolean;
};

// The question to Sanity, in GROQ. One question that asks for two things:
//   "page": *[_id == "coachesPage"][0]  the one Coaches page entry, or null
//                                       if it isn't published
//   "coaches": *[_type == "coach"]       every published coach
//              | coachOrder              head coach, then Order
//                                        (coachOrder.ts)
const coachesPageQuery = `{
  "page": *[_id == "coachesPage"][0] {
    titleEn, titleEs, introEn, introEs
  },
  "coaches": *[_type == "coach"] | ${coachOrder} {
    _id, name, classes, headCoach,
    bioEn, bioEs,
    funFactEn, funFactEs,
    portrait { asset, hotspot, crop, altEn, altEs }
  }
}`;

// The answer the way Sanity sends it. Fields not filled in come back null.
type CoachesPageAnswer = {
  page: {
    titleEn?: string | null;
    titleEs?: string | null;
    introEn?: string | null;
    introEs?: string | null;
  } | null;
  coaches:
    | {
        _id: string;
        name?: string | null;
        classes?: string[] | null;
        headCoach?: boolean | null;
        bioEn?: string | null;
        bioEs?: string | null;
        funFactEn?: string | null;
        funFactEs?: string | null;
        portrait?:
          | (SanityPhoto & { altEn?: string | null; altEs?: string | null })
          | null;
      }[]
    | null;
};

// Text that's really there: not missing, null or only spaces.
function filled(value: string | null | undefined): value is string {
  return typeof value === "string" && value.trim() !== "";
}

// "es" gives Spanish; anything else gives English.
export async function getCoachesPage(
  locale: string,
): Promise<CoachesPageContent | null> {
  // Saved and reused like getFaq: see the comment there (faq.ts).
  "use cache";
  cacheLife("minutes");

  const { page, coaches } =
    await sanityClient.fetch<CoachesPageAnswer>(coachesPageQuery);
  const spanish = locale === "es";
  const title = spanish ? page?.titleEs : page?.titleEn;
  const intro = spanish ? page?.introEs : page?.introEn;
  if (!filled(title) || !filled(intro)) return null;

  const profiles: CoachProfile[] = [];
  let shareImage: CoachesPageContent["shareImage"];
  for (const coach of coaches ?? []) {
    const portrait = coach.portrait;
    const alt = spanish ? portrait?.altEs : portrait?.altEn;
    // Not fully filled in yet: leave it out.
    if (!filled(coach.name) || !portrait?.asset || !filled(alt)) continue;
    shareImage ??= { src: sharePhotoUrl(portrait), alt };
    const bio = spanish ? coach.bioEs : coach.bioEn;
    const funFact = spanish ? coach.funFactEs : coach.funFactEn;
    profiles.push({
      id: coach._id,
      name: coach.name,
      classes: (coach.classes ?? []).filter(filled),
      photo: {
        portrait: portraitPhotoUrl(portrait),
        landscape: landscapePhotoUrl(portrait),
        alt,
      },
      ...(filled(bio) ? { bio } : {}),
      ...(filled(funFact) ? { funFact } : {}),
      headCoach: coach.headCoach === true,
    });
  }

  return {
    title,
    intro,
    coaches: profiles,
    ...(shareImage ? { shareImage } : {}),
  };
}
