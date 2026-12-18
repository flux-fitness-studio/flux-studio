// POST /api/chat: the chat window sends { question, pageLanguage, conversationId }
// and gets { answer } back. Any error status makes the window show chat.error.
// (FLU-82) Search and buildPrompt join when their pieces land.
// (FLU-86) Every answered question is saved to chat_log.
// (FLU-87) Before the AI: the per-visitor limit and the monthly spending cap.
// After it: the answer's cost is added to the month's total.
// Docs: node_modules/next/dist/docs/01-app/01-getting-started/15-route-handlers.md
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
  // [ ] Call searchContent (src/lib/searchContent.ts).
  // [ ] If it fails, return a 500, like the limits check above. Without facts
  //     the AI would guess.

  let answer: string;
  let usage: { inputTokens?: number; outputTokens?: number };
  try {
    // TODO (FLU-99), Step 3: give the AI our rules and the facts.
    // [ ] Write a small plainBuildPrompt in this file. It takes
    //     { question, pieces, pageLanguage } (pieces = the rows from Step 2)
    //     and returns { instructions, prompt }:
    //     - instructions: our rules, like "only answer from the facts"
    //     - prompt: the facts and the question
    //     Keep the question out of instructions, so a visitor can't change
    //     our rules. Olivia's real buildPrompt (FLU-98) replaces this later.
    // [ ] Pass both to generateText.
    // [ ] Save the ids of the rows you used in chat_log (logChat, below).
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
