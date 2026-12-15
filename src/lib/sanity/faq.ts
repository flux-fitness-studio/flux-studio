// getFaq: the FAQ questions and answers from Sanity, in one language, in the
// order set in the Studio. The page passes them to <Faq items={...} />.
// Docs: node_modules/next/dist/docs/01-app/01-getting-started/09-revalidating.md
import { cacheLife } from "next/cache";
import { sanityClient } from "./client";

// What the Faq component needs for each question.
export type FaqItem = {
  question: string;
  answer: string;
};

// The question to Sanity, in GROQ (Sanity's query language):
//   *[_type == "faq"]   every published FAQ entry
//   | order(order asc)  sorted by the Order field, 1 first
//   { ... }             only these fields, in both languages
const faqQuery = `*[_type == "faq"] | order(order asc) {
  questionEn, answerEn, questionEs, answerEs
}`;

// One FAQ entry the way Sanity sends it.
type FaqEntry = {
  questionEn: string;
  answerEn: string;
  questionEs: string;
  answerEs: string;
};

// For the chat's search (loadFaq.ts): every FAQ in both languages, with its
// Sanity ID so each one can be updated in Supabase instead of duplicated.
// Not cached: the loader runs outside the website and always wants the
// latest published FAQs.
const faqForSearchQuery = `*[_type == "faq"] | order(order asc) {
  _id, questionEn, answerEn, questionEs, answerEs
}`;

export type FaqForSearch = FaqEntry & { _id: string };

export async function getFaqForSearch(): Promise<FaqForSearch[]> {
  return sanityClient.fetch<FaqForSearch[]>(faqForSearchQuery);
}

// "es" gives Spanish; anything else gives English.
export async function getFaq(locale: string): Promise<FaqItem[]> {
  // 'use cache': Next.js saves this function's answer and reuses it, so the
  // page doesn't ask Sanity again on every visit.
  "use cache";
  // "minutes": Next.js reuses the saved answer for 1 minute. After that, the
  // next visit still gets the saved answer, but makes Next.js fetch a fresh
  // one in the background, so the visits after it see the change. It isn't a
  // timer: with no visits, nothing is fetched. A visitor who already has the
  // page open can keep their copy for up to 5 minutes.
  // The webhook (after launch) will replace this: Sanity tells the site when
  // something is published.
  // Docs: node_modules/next/dist/docs/01-app/03-api-reference/04-functions/cacheLife.md
  cacheLife("minutes");

  const entries = await sanityClient.fetch<FaqEntry[]>(faqQuery);
  return entries.map((entry) =>
    locale === "es"
      ? { question: entry.questionEs, answer: entry.answerEs }
      : { question: entry.questionEn, answer: entry.answerEn },
  );
}
