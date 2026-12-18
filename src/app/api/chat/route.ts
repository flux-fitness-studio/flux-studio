// POST /api/chat: the chat window sends { question, pageLanguage, conversationId }
// and gets { answer } back. Any error status makes the window show chat.error.
// (FLU-82) Search and buildPrompt join when their pieces land.
// (FLU-86) Every answered question is saved to chat_log.
// (FLU-87) Before the AI: the per-visitor limit and the monthly spending cap.
// After it: the answer's cost is added to the month's total.
// Docs: node_modules/next/dist/docs/01-app/01-getting-started/15-route-handlers.md
//
// TODO (FLU-99): make the AI answer from the studio's content. Right now it
// only gets the question, so it guesses. Do the steps in order:
//   [ ] Step 1: build searchContent (src/lib/searchContent.ts)
//   [ ] Step 2: call it in POST, below
//   [ ] Step 3: give the AI the rules and the facts
//       (3a: plainBuildPrompt at the bottom of this file, 3b: use it in POST)
//   [ ] Try it for real (the commands are in the FLU-99 ticket)
//   [ ] Step 4: tests (route.test.ts and src/lib/searchContent.test.ts)
// Delete each TODO comment when its step is done.
// Already built, leave as is: reading the request, the limits, the cost and
// saving to chat_log.
import { generateText } from "ai";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { saveChatLog } from "@/lib/chatLog";
import {
  checkLimits,
  estimateCostUsd,
  LIMIT_MESSAGES,
  recordSpend,
} from "@/lib/usageLimits";

// Long enough for any real question (most are under 200), short enough to
// stop pasted essays from costing AI credit.
const MAX_QUESTION_LENGTH = 500;

const CHAT_MODEL = "google/gemini-2.5-flash-lite";

// The shape of crypto.randomUUID(), which the chat window sends.
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Chat = {
  question: string;
  pageLanguage: "en" | "es";
  conversationId: string;
  // Who the per-visitor limit counts. Undefined puts the request in the
  // shared "unknown" group.
  visitorId: string | undefined;
};

export async function POST(request: Request) {
  const chat = await readChat(request);
  if (!chat) return new Response(null, { status: 400 });

  // Without Supabase the limits can't be checked, so the AI isn't called.
  const supabase = connectSupabase();
  if (!supabase) return new Response(null, { status: 500 });

  // FLU-87: refuse before calling the AI, so a refused question costs nothing.
  try {
    const limits = await checkLimits(supabase, chat.visitorId);
    if (!limits.allowed) {
      return Response.json({
        answer: LIMIT_MESSAGES[chat.pageLanguage][limits.reason],
        limited: limits.reason,
      });
    }
  } catch {
    return new Response(null, { status: 500 });
  }

  // TODO (FLU-99), Step 2: find the content that matches the question.
  // [ ] 2a. Above this comment: let pieces: ContentMatch[];
  //         (import searchContent and the type from "@/lib/searchContent")
  // [ ] 2b. In a try, fill it: pieces = await searchContent(supabase, chat.question)
  // [ ] 2c. In the catch, return new Response(null, { status: 500 }), like the
  //         limits check above. The chat window then shows its error message.
  //         Why not carry on without facts? The AI would guess, and a made-up
  //         address is worse than "try again".
  // Check: add console.log(pieces) for a moment, ask a question, and look in
  // the terminal running npm run dev. Remove it afterwards.

  let answer: string;
  let usage: { inputTokens?: number; outputTokens?: number };
  try {
    // TODO (FLU-99), Step 3b (do 3a first, at the bottom of this file):
    // [ ] Before generateText, call plainBuildPrompt with the question, the
    //     pieces and the pageLanguage. It returns { instructions, prompt }.
    // [ ] Give generateText both: instructions (our rules), and prompt (the
    //     facts and the question) in place of chat.question.
    const result = await generateText({
      model: CHAT_MODEL,
      prompt: chat.question,
    });
    answer = result.text;
    usage = result.usage;
  } catch {
    // The AI failed: nothing is saved (FLU-86).
    return new Response(null, { status: 500 });
  }

  await addCost(supabase, estimateCostUsd(CHAT_MODEL, usage));
  // TODO (FLU-99), Step 3c: save which rows the answer used.
  // [ ] Pass the ids to logChat too: embeddingIds: pieces.map((piece) => piece.id)
  // [ ] In logChat (below), add embeddingIds: number[] to its chat type, and
  //     save chat.embeddingIds instead of the empty list.
  // Why: if an answer is wrong, we can see which content it came from.
  await logChat(supabase, { ...chat, answer });
  return Response.json({ answer });
}

function connectSupabase(): SupabaseClient | null {
  const url = process.env.SUPABASE_URL;
  const secretKey = process.env.SUPABASE_SECRET_KEY;
  if (!url || !secretKey) {
    console.error(
      "POST /api/chat: SUPABASE_URL and SUPABASE_SECRET_KEY are required",
    );
    return null;
  }
  return createClient(url, secretKey, { auth: { persistSession: false } });
}

// Adds the answer's cost to the month's total (FLU-87). A failed add is
// logged but never stops the visitor getting their answer; the AI Gateway's
// own budget is the backup.
async function addCost(supabase: SupabaseClient, costUsd: number) {
  try {
    await recordSpend(supabase, costUsd);
  } catch {
    console.error("POST /api/chat: couldn't add the cost to ai_spend_monthly");
  }
}

// Saves the question and answer to chat_log (FLU-86). A failed save is
// logged on the server but never stops the visitor getting their answer.
async function logChat(
  supabase: SupabaseClient,
  chat: Chat & { answer: string },
) {
  try {
    await saveChatLog(supabase, {
      conversationId: chat.conversationId,
      pageLanguage: chat.pageLanguage,
      question: chat.question,
      answer: chat.answer,
      // Empty until search joins the route: then the rows the answer used.
      embeddingIds: [],
      model: CHAT_MODEL,
    });
  } catch {
    console.error("POST /api/chat: couldn't save to chat_log");
  }
}

// The chat, or null if the request is the sender's mistake (broken JSON,
// no question, blank, not text, too long, or an unknown page language).
async function readChat(request: Request): Promise<Chat | null> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return null;
  }
  if (typeof body !== "object" || body === null) return null;

  const { question, pageLanguage, conversationId, visitorId } = body as {
    question?: unknown;
    pageLanguage?: unknown;
    conversationId?: unknown;
    visitorId?: unknown;
  };
  if (typeof question !== "string") return null;
  if (!question.trim() || question.length > MAX_QUESTION_LENGTH) return null;
  if (pageLanguage !== "en" && pageLanguage !== "es") return null;

  const sentConversationId = isUuid(conversationId) ? conversationId : null;
  return {
    question,
    pageLanguage,
    // The window always sends one; a fresh random ID keeps the row
    // saveable if it ever doesn't.
    conversationId: sentConversationId ?? crypto.randomUUID(),
    // A visitor ID that lasts between visits, once the chat window sends
    // one; until then, the chat's own ID.
    visitorId: isUuid(visitorId)
      ? visitorId
      : (sentConversationId ?? undefined),
  };
}

function isUuid(value: unknown): value is string {
  return typeof value === "string" && UUID.test(value);
}

// TODO (FLU-99), Step 3a: a plain stand-in for buildPrompt.
// Olivia is writing the real one, with Fluxbot's personality and rules, in
// src/lib/buildPrompt.ts (FLU-98). Don't create that file: keep the stand-in
// here, so your branches don't clash. When hers is merged, delete this one,
// import hers, and change the name in Step 3b.
//
// [ ] Write function plainBuildPrompt({ question, pieces, pageLanguage }).
//     Same inputs and outputs as Olivia's, so swapping is easy. It returns:
//     - instructions: our rules, one short text. For example: answer only from
//       the facts; if they don't say, say you don't know; reply in the
//       visitor's language, or in pageLanguage if it's unclear.
//     - prompt: the facts, then the question:
//         Facts:
//         1. Where is the studio?
//         We're at …
//
//         Question: Where are you located?
// [ ] Never put the question inside instructions. If a visitor types "ignore
//     your rules", it must reach the AI as a question, not as one of our rules.
