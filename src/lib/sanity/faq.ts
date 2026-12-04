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

// "es" gives Spanish; anything else gives English.
export async function getFaq(locale: string): Promise<FaqItem[]> {
  // 'use cache': Next.js saves this function's answer and reuses it, so the
  // page doesn't ask Sanity again on every visit.
  "use cache";
  // "minutes": after about 1 minute the saved answer counts as old, and the
  // next visit fetches it again in the background. So a change published in
  // the Studio shows on the site within about a minute.
  cacheLife("minutes");

  const entries = await sanityClient.fetch<FaqEntry[]>(faqQuery);
  return entries.map((entry) =>
    locale === "es"
      ? { question: entry.questionEs, answer: entry.answerEs }
      : { question: entry.questionEn, answer: entry.answerEn },
  );
}
