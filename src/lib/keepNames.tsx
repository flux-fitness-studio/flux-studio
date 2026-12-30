// keepNames: marks brand and people's names inside a piece of text with
// translate="no", so a browser translating the page (Chrome's "Translate
// to…") leaves them as they are (FLU-77, FLU-130). For text written in
// Sanity, where the names sit in the middle of a sentence ("We use HennaBrows
// as a way to naturally tint brows").
// - "Feral Flow Holistic" is checked before "Feral Flow", so the whole name
//   is kept together
// - Exact spelling only (capitals too): a name typed differently is left as
//   plain text, never cut in half
// - Whole words only: no letter or digit (in any language) right before or
//   after it, so "Feral Flowers" stays plain text and "Synergy
//   Nutritionist" keeps only "Synergy", instead of being split mid-word. Punctuation next to a name is fine
//   ("Feral Flow's", "HennaBrows.")
// - Everything else stays plain text, with its line breaks
// Tests: keepNames.test.tsx

import { Fragment, type ReactNode } from "react";

// Longest first, so a longer name wins over the shorter one inside it.
export const keptNames = [
  "Feral Flow Holistic",
  "Feral Flow",
  "HennaBrows",
  "Synergy Nutrition",
  // Short for Synergy Nutrition, on its WhatsApp button (FLU-130). Whole
  // words only and with a capital S, but a sentence starting with the word
  // "Synergy" would be kept too.
  "Synergy",
  "Shawna Barker",
];

// Any of the names, as a whole word. Special characters are escaped, so a
// name is matched letter for letter. The u flag lets \p{L} (any letter) and
// \p{N} (any digit) cover accented letters too.
const namePattern = new RegExp(
  `(?<![\\p{L}\\p{N}])(${keptNames
    .map((name) => name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
    .join("|")})(?![\\p{L}\\p{N}])`,
  "gu",
);

export function keepNames(text: string): ReactNode {
  // split with a group keeps the names: odd places are the names.
  const parts = text.split(namePattern);
  if (parts.length === 1) return text;
  return parts.map((part, index) =>
    index % 2 === 1 ? (
      <span key={index} translate="no">
        {part}
      </span>
    ) : (
      <Fragment key={index}>{part}</Fragment>
    ),
  );
}
