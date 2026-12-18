// getContentForSearch: everything from Sanity that the chat can answer from,
// in both languages, in one question to Sanity (FLU-85). The loader
// (loadContent.ts) turns it into chunks and saves them in Supabase.
// Left out on purpose:
// - Policies: still placeholder text, and the chat would quote it as real
// - Privacy, the footer and photos: not something visitors ask the chat about
// - Prices: they're on Fitco, not in Sanity
import type { HoursRow } from "../hours";
import { sanityClient } from "./client";

// Each entry keeps its Sanity ID (_id), so its rows can be updated later
// instead of added again.
export type FaqEntry = {
  _id: string;
  questionEn: string;
  answerEn: string;
  questionEs: string;
  answerEs: string;
};

export type StudioEntry = {
  _id: string;
  phone: string;
  address: {
    street: string;
    city: string;
    region: string;
    postalCode: string;
  };
  hours: HoursRow[];
};

export type ClassEntry = {
  _id: string;
  name: string;
  descriptionEn: string;
  descriptionEs: string;
};

export type CoachEntry = {
  _id: string;
  name: string;
  classes: string[]; // the class names ticked in the Studio
};

// About, and the headings of the Classes and Coaches sections.
export type SectionEntry = {
  _id: string;
  titleEn: string;
  introEn: string;
  titleEs: string;
  introEs: string;
};

// null: that entry isn't published.
export type ContentForSearch = {
  faqs: FaqEntry[];
  studio: StudioEntry | null;
  classes: ClassEntry[];
  coaches: CoachEntry[];
  about: SectionEntry | null;
  classesSection: SectionEntry | null;
  coachesSection: SectionEntry | null;
};

// GROQ: one { } that asks for seven things. [0] = the one entry, or null.
const sectionFields = `{ _id, titleEn, introEn, titleEs, introEs }`;
const contentQuery = `{
  "faqs": *[_type == "faq"] | order(order asc) {
    _id, questionEn, answerEn, questionEs, answerEs
  },
  "studio": *[_id == "studioDetails"][0] {
    _id, phone,
    address { street, city, region, postalCode },
    hours[] { days, opens, closes }
  },
  "classes": *[_type == "class"] | order(order asc) {
    _id, name, descriptionEn, descriptionEs
  },
  "coaches": *[_type == "coach"] | order(order asc) { _id, name, classes },
  "about": *[_id == "aboutSection"][0] ${sectionFields},
  "classesSection": *[_id == "classesSection"][0] ${sectionFields},
  "coachesSection": *[_id == "coachesSection"][0] ${sectionFields}
}`;

// Not cached, and straight from Sanity instead of its fast copy (useCdn:
// false): the loader should always save what was just published.
export async function getContentForSearch(): Promise<ContentForSearch> {
  return sanityClient
    .withConfig({ useCdn: false })
    .fetch<ContentForSearch>(contentQuery);
}
