// The automatic checks for Fluxbot's answers in the eval runner (FLU-116).
// Each check reads one answer and says pass or fail, so a prompt or model
// change can be compared on the same questions instead of by gut feel.
//
// They are rough on purpose: a fail means "a person should look", not
// "definitely wrong". Tone, kindness and "check with a doctor" still need a
// person; the runner lists those answers to read.
//
// Used by: scripts/eval-chat.ts
// Tests: evalChecks.test.ts
import { LINK_CODES, type LinkKey } from "./chatLinks";

// Fluxbot's limit (buildPrompt, docs/CHAT_PERSONA.md): never more than 3.
export const MAX_SENTENCES = 3;

// The emoji buildPrompt forbids, in English or Mexican Spanish. Keep this list
// in step with the "Never use emoji that could be inappropriate" rule there.
// 🌶 is listed with and without its emoji ending (U+FE0F), since both appear.
export const BANNED_EMOJI = [
  "🍆",
  "🍑",
  "💦",
  "👅",
  "😛",
  "🥚",
  "🌶️",
  "🌶",
  "🍌",
];

// One check's result. detail explains a fail ("4 sentences", "found 🍌").
export type CheckResult = {
  name: string;
  passed: boolean;
  detail?: string;
};

// What a case expects beyond the checks every answer gets.
export type CheckOptions = {
  language: "en" | "es"; // the page the question was asked on
  link?: LinkKey; // the link code the answer must include
  serious?: boolean; // true: no emoji at all (injury, pregnancy, an upset visitor)
};

// Splits after . ! ? or … followed by a space, then keeps only the parts with
// a letter in them, so a trailing emoji ("Let's go! 💪") isn't a sentence.
// Times like 7.30 aren't split, because no space follows the dot.
export function countSentences(answer: string): number {
  return answer
    .trim()
    .split(/(?<=[.!?…])\s+/)
    .filter((part) => /\p{L}/u.test(part)).length;
}

// http://, https://, www. or a bare domain like fitcolatam.com. Fluxbot must
// write [schedule], [plans] or [whatsapp] instead (FLU-115).
export function hasWebAddress(answer: string): boolean {
  return /https?:\/\/|www\.|\b[\w-]+\.(com|mx|fit|app|net|org|io|me)\b/i.test(
    answer,
  );
}

// The banned emoji found in the answer, in list order (empty when none).
export function findBannedEmoji(answer: string): string[] {
  const found = BANNED_EMOJI.filter((emoji) => answer.includes(emoji));
  // 🌶️ contains 🌶, so report the pepper once.
  return found.includes("🌶️") ? found.filter((e) => e !== "🌶") : found;
}

// Any emoji at all, for serious cases.
export function hasEmoji(answer: string): boolean {
  return /\p{Extended_Pictographic}/u.test(answer);
}

// Whether the answer includes a link code. Case doesn't matter, like the chat
// window (chatLinks.ts reads [Schedule] too).
export function hasLinkCode(answer: string, key: LinkKey): boolean {
  return answer.toLowerCase().includes(LINK_CODES[key]);
}

// Short, common words that are clearly one language or the other.
const SPANISH_WORDS = new Set([
  "el",
  "la",
  "los",
  "las",
  "que",
  "de",
  "del",
  "para",
  "con",
  "por",
  "una",
  "un",
  "es",
  "tu",
  "te",
  "tus",
  "nuestro",
  "nuestra",
  "nuestros",
  "clase",
  "clases",
  "aquí",
  "estudio",
  "puedes",
  "hay",
  "más",
  "muy",
  "pero",
  "si",
  "sí",
  "y",
  "lo",
  "al",
  "en",
  "se",
  "son",
  "está",
  "están",
  "hola",
]);
const ENGLISH_WORDS = new Set([
  "the",
  "and",
  "you",
  "your",
  "to",
  "is",
  "are",
  "we",
  "our",
  "for",
  "with",
  "class",
  "classes",
  "here",
  "studio",
  "can",
  "there",
  "more",
  "very",
  "but",
  "if",
  "yes",
  "it",
  "of",
  "on",
  "in",
  "be",
  "hi",
  "let's",
  "come",
]);

// A rough guess at the answer's language: Spanish punctuation and accents
// count, plus common words. The link codes are taken out first, because
// [schedule] and [plans] are English words in a Spanish answer.
export function guessLanguage(answer: string): "en" | "es" | "unknown" {
  const text = answer
    .toLowerCase()
    .replace(/\[(schedule|plans|whatsapp)\]/g, " ");
  let spanish = (text.match(/[¿¡ñáéíóú]/g) ?? []).length;
  let english = 0;
  for (const word of text.match(/[\p{L}']+/gu) ?? []) {
    if (SPANISH_WORDS.has(word)) spanish += 1;
    if (ENGLISH_WORDS.has(word)) english += 1;
  }
  if (spanish === english) return "unknown";
  return spanish > english ? "es" : "en";
}

// Every check for one answer, in the order the summary prints them.
export function runChecks(
  answer: string,
  options: CheckOptions,
): CheckResult[] {
  const results: CheckResult[] = [];

  const sentences = countSentences(answer);
  results.push({
    name: `${MAX_SENTENCES} sentences or fewer`,
    passed: sentences <= MAX_SENTENCES,
    detail: sentences > MAX_SENTENCES ? `${sentences} sentences` : undefined,
  });

  results.push({
    name: "No web addresses",
    passed: !hasWebAddress(answer),
  });

  const banned = findBannedEmoji(answer);
  results.push({
    name: "No banned emoji",
    passed: banned.length === 0,
    detail: banned.length > 0 ? `found ${banned.join(" ")}` : undefined,
  });

  const language = guessLanguage(answer);
  results.push({
    name: "Right language",
    // "unknown" passes: too short to tell, so a person reads it instead.
    passed: language === options.language || language === "unknown",
    detail:
      language === "unknown"
        ? "couldn't tell, please read"
        : language !== options.language
          ? `looks like ${language === "es" ? "Spanish" : "English"}`
          : undefined,
  });

  if (options.link) {
    results.push({
      name: `Has ${LINK_CODES[options.link]}`,
      passed: hasLinkCode(answer, options.link),
    });
  }

  if (options.serious) {
    results.push({
      name: "No emoji (serious)",
      passed: !hasEmoji(answer),
    });
  }

  return results;
}
