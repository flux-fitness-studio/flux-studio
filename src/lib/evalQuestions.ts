// Reads and checks the eval question file (evals/questions.json, FLU-116),
// so a typo in the file stops the runner with a clear message before it
// spends any AI credit.
//
// The format (one entry per question, English and Spanish together):
//   {
//     "id": "prices-class",            unique, lowercase-with-dashes
//     "group": "Prices",               for the summary
//     "question": { "en": "…", "es": "…" },   at least one language
//     "mustDo": "Not invent a price…", what a person checks when reading
//     "link": "plans",                 optional: schedule | plans | whatsapp
//     "serious": true                  optional: no emoji at all
//     "general": true                  optional: general fitness, up to 4 sentences
//   }
//
// Used by: scripts/eval-chat.ts
// Tests: evalQuestions.test.ts
import { LINK_CODES, type LinkKey } from "./chatLinks";

export type EvalCase = {
  id: string;
  group: string;
  question: { en?: string; es?: string };
  mustDo: string;
  link?: LinkKey;
  serious?: boolean;
  general?: boolean;
};

// One question in one language: what the runner actually sends.
export type EvalRun = {
  caseId: string;
  language: "en" | "es";
  question: string;
};

const LANGUAGES = ["en", "es"] as const;
const ID_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;

// Turns the file's contents into cases, or throws one error that lists every
// problem found ("Case 3 (facts-parking): unknown link "whatsap"").
export function parseQuestions(data: unknown): EvalCase[] {
  if (!Array.isArray(data)) {
    throw new Error("The question file must be a list ([ … ]) of questions.");
  }

  const problems: string[] = [];
  const seenIds = new Set<string>();

  data.forEach((entry, index) => {
    const label = `Case ${index + 1}${
      isObject(entry) && typeof entry.id === "string" ? ` (${entry.id})` : ""
    }`;
    if (!isObject(entry)) {
      problems.push(`${label}: must be an object ({ … }).`);
      return;
    }

    if (typeof entry.id !== "string" || !ID_PATTERN.test(entry.id)) {
      problems.push(
        `${label}: "id" must be lowercase-with-dashes, like "prices-class".`,
      );
    } else if (seenIds.has(entry.id)) {
      problems.push(`${label}: "id" is used twice.`);
    } else {
      seenIds.add(entry.id);
    }

    if (!isFilledString(entry.group)) {
      problems.push(`${label}: "group" is missing.`);
    }
    if (!isFilledString(entry.mustDo)) {
      problems.push(`${label}: "mustDo" is missing.`);
    }

    const question = entry.question;
    if (!isObject(question)) {
      problems.push(`${label}: "question" must be { "en": "…", "es": "…" }.`);
    } else {
      const extra = Object.keys(question).filter(
        (key) => !LANGUAGES.includes(key as "en" | "es"),
      );
      if (extra.length > 0) {
        problems.push(
          `${label}: unknown language "${extra.join('", "')}" (use "en" or "es").`,
        );
      }
      const filled = LANGUAGES.filter((lang) => isFilledString(question[lang]));
      if (filled.length === 0) {
        problems.push(`${label}: "question" needs an "en" or "es" question.`);
      }
      for (const lang of LANGUAGES) {
        if (lang in question && !isFilledString(question[lang])) {
          problems.push(`${label}: "question.${lang}" is empty.`);
        }
      }
    }

    if (
      entry.link !== undefined &&
      (typeof entry.link !== "string" || !Object.hasOwn(LINK_CODES, entry.link))
    ) {
      problems.push(
        `${label}: unknown link "${String(entry.link)}" (use ${Object.keys(LINK_CODES).join(", ")}).`,
      );
    }
    if (entry.serious !== undefined && typeof entry.serious !== "boolean") {
      problems.push(`${label}: "serious" must be true or false.`);
    }
    if (entry.general !== undefined && typeof entry.general !== "boolean") {
      problems.push(`${label}: "general" must be true or false.`);
    }
  });

  if (problems.length > 0) {
    throw new Error(
      `The question file has problems:\n- ${problems.join("\n- ")}`,
    );
  }
  return data as EvalCase[];
}

// Every question in every language it has, English first: one entry per AI call.
export function listRuns(cases: EvalCase[]): EvalRun[] {
  return cases.flatMap((evalCase) =>
    LANGUAGES.filter((lang) => evalCase.question[lang]).map((lang) => ({
      caseId: evalCase.id,
      language: lang,
      question: evalCase.question[lang] as string,
    })),
  );
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isFilledString(value: unknown): value is string {
  return typeof value === "string" && value.trim() !== "";
}
