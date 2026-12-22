// Link codes in Fluxbot's answers (FLU-115).
// Fluxbot never writes a web address. It writes a short code instead:
// [schedule], [plans] or [whatsapp]. The chat window (ChatWindow) swaps each
// code for a labelled link ("Schedule", "Plans", "WhatsApp"), so:
// - the AI can never invent or mistype a link: only these three exist
// - the labels come from the dictionaries, not the AI
// - long addresses never spill out of the chat bubble
// buildPrompt tells the AI about the codes; this file is the one list of them.
// Kept separate from buildPrompt so the browser never loads Fluxbot's rules.
// Tests: chatLinks.test.ts

import { fitcoPackagesUrl, fitcoScheduleUrl } from "./site";

export const LINK_CODES = {
  schedule: "[schedule]", // Fitco classes: times and booking
  plans: "[plans]", // Fitco plans: prices and packages
  whatsapp: "[whatsapp]", // a WhatsApp chat with the studio
} as const;

export type LinkKey = keyof typeof LINK_CODES;

// A piece of an answer: plain text, or one of the link codes.
export type AnswerPart =
  { type: "text"; text: string } | { type: "link"; key: LinkKey };

// Finds the codes. Case doesn't matter, in case the AI writes [Schedule].
const CODE_PATTERN = /\[(schedule|plans|whatsapp)\]/gi;

// "Book on our [schedule]!" →
// [{ text: "Book on our " }, { link: "schedule" }, { text: "!" }]
// Anything in brackets that isn't one of our codes stays as text.
export function splitAnswer(answer: string): AnswerPart[] {
  const parts: AnswerPart[] = [];
  let last = 0;
  for (const match of answer.matchAll(CODE_PATTERN)) {
    if (match.index > last) {
      parts.push({ type: "text", text: answer.slice(last, match.index) });
    }
    parts.push({ type: "link", key: match[1].toLowerCase() as LinkKey });
    last = match.index + match[0].length;
  }
  if (last < answer.length) {
    parts.push({ type: "text", text: answer.slice(last) });
  }
  return parts;
}

// The studio's WhatsApp chat, from its phone number in Sanity, built the same
// way as About's WhatsApp button: "+52 954 127 3792" → wa.me/529541273792
// (wa.me wants digits only, no "+").
export function whatsappUrlFor(phone: string): string {
  return `https://wa.me/${phone.replace(/\D/g, "")}`;
}

// Where a code links to. null when there's no WhatsApp link (Studio details
// not published yet): the chat then shows the label as plain text.
export function linkHref(
  key: LinkKey,
  whatsappUrl: string | null | undefined,
): string | null {
  if (key === "schedule") return fitcoScheduleUrl;
  if (key === "plans") return fitcoPackagesUrl;
  return whatsappUrl ?? null;
}
