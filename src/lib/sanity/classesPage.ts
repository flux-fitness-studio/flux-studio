// getClassesPage: the Classes page's content from Sanity (FLU-118), in one
// language. The page passes it to ClassPicker and ClassDetails.
// - The page's title (h1) and intro: the classesPage entry (FLU-119)
// - Every class, in the Studio's Order, with the fields FLU-119 adds: card
//   text, category, length, Who it's for, card photo and section photo. The
//   description is the one Fluxbot already uses.
// - Both photos come as 4:5 links (portraitPhotoUrl), the shape of the
//   page's cards and sections, cut around the hotspot.
// - shareImage: the first ready class's section photo at 1200 × 630
//   (sharePhotoUrl), the picture when the link is shared (FLU-137). None if
//   no class is ready, so the link shows the Home page's hero instead.
// - Returns null until the classesPage entry is published, so the page is
//   "not found" instead of empty (like Policies and Privacy).
// - A class that isn't fully filled in yet (no card text, no photo…) is left
//   out, so the page never shows a broken card. durationMinutes is optional:
//   without it, the page doesn't show a length.
// Until FLU-119 is in the Studio, Sanity simply has none of these fields, so
// this returns null and the page stays "not found".
// Tests: classesPage.test.ts
// Docs: node_modules/next/dist/docs/01-app/01-getting-started/09-revalidating.md
import { cacheLife } from "next/cache";
import { sanityClient } from "./client";
import { portraitPhotoUrl, sharePhotoUrl, type SanityPhoto } from "./image";

export type ClassesPageContent = {
  title: string;
  intro: string;
  classes: ClassDetail[];
  // The first class's section photo at 1200 × 630, for shared links
  // (FLU-137).
  shareImage?: { src: string; alt: string };
};

// One class, in one language. Same names as FLU-119's fields, without En/Es.
export type ClassDetail = {
  // As typed in the Studio. Never translated.
  name: string;
  category: string;
  // The class's length in minutes, if the Studio has one.
  durationMinutes?: number;
  // One line, shown when the class's card opens.
  cardText: string;
  description: string;
  whoFor: string;
  // 4:5 photo links (portraitPhotoUrl, image.ts), cut around the hotspot.
  cardPhoto: { src: string; alt: string };
  sectionPhoto: { src: string; alt: string };
};

// The question to Sanity, in GROQ. One question that asks for two things:
//   "page": *[_id == "classesPage"][0]  the one Classes page entry, or null
//                                       if it isn't published
//   "classes": *[_type == "class"]       every published class
//              | order(order asc)        sorted by the Order field
const classesPageQuery = `{
  "page": *[_id == "classesPage"][0] {
    titleEn, titleEs, introEn, introEs
  },
  "classes": *[_type == "class"] | order(order asc) {
    name,
    categoryEn, categoryEs,
    durationMinutes,
    cardTextEn, cardTextEs,
    descriptionEn, descriptionEs,
    whoForEn, whoForEs,
    cardPhoto { asset, hotspot, crop, altEn, altEs },
    sectionPhoto { asset, hotspot, crop, altEn, altEs }
  }
}`;

// A photo with alt text in both languages. null when it isn't uploaded.
type PhotoAnswer = (SanityPhoto & { altEn?: string; altEs?: string }) | null;

// The answer the way Sanity sends it. Fields not filled in come back null.
type ClassesPageAnswer = {
  page: {
    titleEn?: string | null;
    titleEs?: string | null;
    introEn?: string | null;
    introEs?: string | null;
  } | null;
  classes: {
    name?: string | null;
    categoryEn?: string | null;
    categoryEs?: string | null;
    durationMinutes?: number | null;
    cardTextEn?: string | null;
    cardTextEs?: string | null;
    descriptionEn?: string | null;
    descriptionEs?: string | null;
    whoForEn?: string | null;
    whoForEs?: string | null;
    cardPhoto?: PhotoAnswer;
    sectionPhoto?: PhotoAnswer;
  }[];
};

// Text that's really there: not missing, null or only spaces.
function filled(value: string | null | undefined): value is string {
  return typeof value === "string" && value.trim() !== "";
}

// The photo's link and alt text in one language, or null if it's missing.
function photoIn(photo: PhotoAnswer | undefined, spanish: boolean) {
  const alt = spanish ? photo?.altEs : photo?.altEn;
  if (!photo?.asset || !filled(alt)) return null;
  return { src: portraitPhotoUrl(photo), alt };
}

// "es" gives Spanish; anything else gives English.
export async function getClassesPage(
  locale: string,
): Promise<ClassesPageContent | null> {
  // Saved and reused like getFaq: see the comment there (faq.ts).
  "use cache";
  cacheLife("minutes");

  const { page, classes } =
    await sanityClient.fetch<ClassesPageAnswer>(classesPageQuery);
  const spanish = locale === "es";
  const title = spanish ? page?.titleEs : page?.titleEn;
  const intro = spanish ? page?.introEs : page?.introEn;
  if (!filled(title) || !filled(intro)) return null;

  const details: ClassDetail[] = [];
  let shareImage: ClassesPageContent["shareImage"];
  for (const item of classes ?? []) {
    const category = spanish ? item.categoryEs : item.categoryEn;
    const cardText = spanish ? item.cardTextEs : item.cardTextEn;
    const description = spanish ? item.descriptionEs : item.descriptionEn;
    const whoFor = spanish ? item.whoForEs : item.whoForEn;
    const cardPhoto = photoIn(item.cardPhoto, spanish);
    const sectionPhoto = photoIn(item.sectionPhoto, spanish);
    // Not fully filled in yet: leave it out.
    if (
      !filled(item.name) ||
      !filled(category) ||
      !filled(cardText) ||
      !filled(description) ||
      !filled(whoFor) ||
      !cardPhoto ||
      !sectionPhoto
    ) {
      continue;
    }
    // Checked above: the section photo has a file and alt text.
    shareImage ??= {
      src: sharePhotoUrl(item.sectionPhoto!),
      alt: sectionPhoto.alt,
    };
    const minutes = item.durationMinutes;
    details.push({
      name: item.name,
      category,
      // Only a real length: no 0, negative or missing value.
      ...(typeof minutes === "number" && minutes > 0
        ? { durationMinutes: minutes }
        : {}),
      cardText,
      description,
      whoFor,
      cardPhoto,
      sectionPhoto,
    });
  }

  return {
    title,
    intro,
    classes: details,
    ...(shareImage ? { shareImage } : {}),
  };
}
