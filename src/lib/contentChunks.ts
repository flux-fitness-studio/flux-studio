// The converters: each one turns a Sanity entry into chunks (FLU-85).
// A chunk is one text that gets its own embedding and its own row in
// content_embeddings. Our entries are short and about one thing each, so one
// entry = one chunk per language: English and Spanish.
// Only text in, text out here: no Sanity, AI or Supabase. loadContent.ts does
// the rest, the same way for every type.
// The wording matters: the search compares a visitor's question with this
// text, and the AI answers from it. So each chunk says what it's about in full
// sentences or labels ("Opening hours:"), never only a list of values.
// Tests: contentChunks.test.ts
import { hoursLine } from "./hours";
import type {
  ClassEntry,
  CoachEntry,
  ContentForSearch,
  FaqEntry,
  SectionEntry,
  StudioEntry,
} from "./sanity/contentForSearch";
import { studio as site } from "./site";

type Language = "en" | "es";

// One row of content_embeddings, before its embedding is added.
export type ContentChunk = {
  source_id: string; // the entry's ID in Sanity
  source_type: "faq" | "studio" | "class" | "coach" | "section";
  language: Language;
  title: string;
  content: string;
};

type Text = { title: string; content: string };

// What every converter does at the end: one entry, one row per language.
function toChunks(
  source_id: string,
  source_type: ContentChunk["source_type"],
  text: Record<Language, Text>,
): ContentChunk[] {
  return [
    { source_id, source_type, language: "en", ...text.en },
    { source_id, source_type, language: "es", ...text.es },
  ];
}

// ["Isa", "Sofi", "Ale"] → "Isa, Sofi and Ale" / "Isa, Sofi y Ale".
function list(names: string[], language: Language): string {
  const locale = language === "es" ? "es-MX" : "en-GB";
  return new Intl.ListFormat(locale, { type: "conjunction" }).format(names);
}

// The question and the answer together, so a visitor's wording can match
// either one.
export function faqToChunks(faq: FaqEntry): ContentChunk[] {
  return toChunks(faq._id, "faq", {
    en: {
      title: faq.questionEn,
      content: `${faq.questionEn}\n${faq.answerEn}`,
    },
    es: {
      title: faq.questionEs,
      content: `${faq.questionEs}\n${faq.answerEs}`,
    },
  });
}

// The address, phone and hours, with the hours written like on the website.
export function studioToChunks(entry: StudioEntry): ContentChunk[] {
  const { street, city, region, postalCode } = entry.address;
  const address = `${street}, ${city}, ${region} ${postalCode}`;
  const hours = (language: Language) =>
    entry.hours.map((row) => hoursLine(row, language)).join("\n");

  return toChunks(entry._id, "studio", {
    en: {
      title: "Address, phone and opening hours",
      content: `${site.name}: address, phone and opening hours
Address: ${address}, Mexico
Phone and WhatsApp: ${entry.phone}
Opening hours:
${hours("en")}`,
    },
    es: {
      title: "Dirección, teléfono y horario",
      content: `${site.name}: dirección, teléfono y horario
Dirección: ${address}, México
Teléfono y WhatsApp: ${entry.phone}
Horario:
${hours("es")}`,
    },
  });
}

// The description, plus every coach who teaches it. The names are in here as
// well as in each coach's own chunk: the search only returns a few rows, so
// "Who teaches Bike & Beats?" needs one row with all the names.
export function classToChunks(
  entry: ClassEntry,
  coaches: CoachEntry[],
): ContentChunk[] {
  const names = coaches
    .filter((coach) => coach.classes?.includes(entry.name))
    .map((coach) => coach.name);
  const hasCoaches = names.length > 0;

  return toChunks(entry._id, "class", {
    en: {
      title: entry.name,
      content: `${entry.name} is a class at ${site.name}.
${entry.descriptionEn}${hasCoaches ? `\nCoaches who teach ${entry.name}: ${list(names, "en")}.` : ""}`,
    },
    es: {
      title: entry.name,
      content: `${entry.name} es una clase de ${site.name}.
${entry.descriptionEs}${hasCoaches ? `\nCoaches que dan ${entry.name}: ${list(names, "es")}.` : ""}`,
    },
  });
}

// Class names are joined with commas only: "Strength & Tempo and Sculpt &
// Pulse" is hard to read. The head coach (the Studio's Head coach switch)
// says so, so "Who's the head coach?" finds them.
export function coachToChunks(coach: CoachEntry): ContentChunk[] {
  const classes = (coach.classes ?? []).join(", ");
  const head = coach.headCoach === true;

  return toChunks(coach._id, "coach", {
    en: {
      title: coach.name,
      content: `${coach.name} is ${head ? "the head coach" : "a coach"} at ${site.name}.${classes && ` Classes: ${classes}.`}`,
    },
    es: {
      title: coach.name,
      content: `${coach.name} es ${head ? "el head coach" : "coach"} en ${site.name}.${classes && ` Clases: ${classes}.`}`,
    },
  });
}

// About, and the Classes and Coaches headings. names: an extra line at the
// end, so "What classes do you have?" finds one row that lists them all.
export function sectionToChunks(
  section: SectionEntry,
  names?: Record<Language, string>,
): ContentChunk[] {
  return toChunks(section._id, "section", {
    en: {
      title: section.titleEn,
      content: [section.titleEn, section.introEn, names?.en]
        .filter(Boolean)
        .join("\n"),
    },
    es: {
      title: section.titleEs,
      content: [section.titleEs, section.introEs, names?.es]
        .filter(Boolean)
        .join("\n"),
    },
  });
}

// Everything from Sanity → every chunk. A new content type gets its converter
// above and one line here.
export function contentToChunks(content: ContentForSearch): ContentChunk[] {
  const { faqs, studio, classes, coaches } = content;
  const { about, classesSection, coachesSection } = content;
  const classNames = classes.map((entry) => entry.name).join(", ");
  const coachNames = coaches.map((coach) => coach.name);

  return [
    ...faqs.flatMap(faqToChunks),
    ...(studio ? studioToChunks(studio) : []),
    ...classes.flatMap((entry) => classToChunks(entry, coaches)),
    ...coaches.flatMap(coachToChunks),
    ...(about ? sectionToChunks(about) : []),
    ...(classesSection
      ? sectionToChunks(classesSection, {
          en: `All classes: ${classNames}.`,
          es: `Todas las clases: ${classNames}.`,
        })
      : []),
    ...(coachesSection
      ? sectionToChunks(coachesSection, {
          en: `All coaches: ${list(coachNames, "en")}.`,
          es: `Todos los coaches: ${list(coachNames, "es")}.`,
        })
      : []),
  ];
}
