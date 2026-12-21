// POST /api/chat: the chat window sends { question, pageLanguage, conversationId }
// and gets { answer } back. Any error status makes the window show chat.error.
// (FLU-99) Before the AI: search our content for the question (searchContent),
// then give the AI our rules, the rows found and the question (plainBuildPrompt).
// (FLU-86) Every answered question is saved to chat_log.
// (FLU-87) Before the AI: the per-visitor limit and the monthly spending cap.
// After it: the answer's cost is added to the month's total.
// Docs: node_modules/next/dist/docs/01-app/01-getting-started/15-route-handlers.md
import { generateText } from "ai";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { saveChatLog } from "@/lib/chatLog";
import { searchContent, type ContentMatch } from "@/lib/searchContent";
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

  // FLU-99: find the content that matches the question. If the search fails,
  // the AI isn't called: without facts it would guess.
  let chunks: ContentMatch[];
  try {
    chunks = await searchContent(supabase, chat.question);
  } catch {
    console.error("POST /api/chat: the content search failed");
    return new Response(null, { status: 500 });
  }

  let answer: string;
  let usage: { inputTokens?: number; outputTokens?: number };
  try {
    // Our rules (instructions) and the facts plus the question (prompt).
    const { instructions, prompt } = plainBuildPrompt({
      question: chat.question,
      chunks,
      pageLanguage: chat.pageLanguage,
    });
    const result = await generateText({
      model: CHAT_MODEL,
      instructions,
      prompt,
    });
    answer = result.text;
    usage = result.usage;
  } catch {
    // The AI failed: nothing is saved (FLU-86).
    return new Response(null, { status: 500 });
  }

  await addCost(supabase, estimateCostUsd(CHAT_MODEL, usage));
  await logChat(supabase, {
    ...chat,
    answer,
    embeddingIds: chunks.map((chunk) => chunk.id),
  });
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
  chat: Chat & { answer: string; embeddingIds: number[] },
) {
  try {
    await saveChatLog(supabase, {
      conversationId: chat.conversationId,
      pageLanguage: chat.pageLanguage,
      question: chat.question,
      answer: chat.answer,
      // The content_embeddings rows the AI was given (FLU-99).
      embeddingIds: chat.embeddingIds,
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

// plainBuildPrompt: a plain stand-in until Olivia's buildPrompt (FLU-98,
// src/lib/buildPrompt.ts) is merged. Same inputs and outputs, so swapping it
// in is a one-line change.
// - instructions: our rules. Never contains the question, so a visitor can't
//   rewrite the rules by typing "ignore your instructions…".
// - prompt: the facts the search found, then the question.
// Languages follow docs/DECISIONS.md: the visitor's language, else the page's.
type PromptInput = {
  question: string;
  chunks: ContentMatch[];
  pageLanguage: "en" | "es";
};

function plainBuildPrompt({ question, chunks, pageLanguage }: PromptInput) {
  const pageLanguageName = pageLanguage === "es" ? "Spanish" : "English";
  const instructions = [
    "You answer visitors' questions on the Flux Fitness Studio website.",
    "Answer only from the facts you're given. If they don't answer the question, say you don't know and suggest contacting the studio. Never make up details.",
    `Reply in the language of the visitor's question. If that's unclear, reply in ${pageLanguageName}.`,
    "In Spanish, use Mexican Spanish and speak to the visitor as tú. In English, use British English.",
    "Keep answers short: one to three sentences.",
  ].join("\n");

  // Each fact with its title, when it has one.
  const facts = chunks
    .map((chunk) =>
      chunk.title ? `${chunk.title}\n${chunk.content}` : chunk.content,
    )
    .join("\n\n");

  const prompt = `Facts:\n${facts || "(none found)"}\n\nThe visitor's question:\n${question}`;
  return { instructions, prompt };
}
