// POST /api/chat: the chat window sends { question, pageLanguage, conversationId }
// and gets { answer } back. Any error status makes the window show chat.error.
// (FLU-82) Search and buildPrompt join when their pieces land; the
// per-visitor limit and spending cap (FLU-87) join after that.
// (FLU-86) Every answered question is saved to chat_log.
// Docs: node_modules/next/dist/docs/01-app/01-getting-started/15-route-handlers.md
import { generateText } from "ai";
import { createClient } from "@supabase/supabase-js";
import { saveChatLog } from "@/lib/chatLog";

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
};

export async function POST(request: Request) {
  const chat = await readChat(request);
  if (!chat) return new Response(null, { status: 400 });

  let answer: string;
  try {
    const { text } = await generateText({
      model: CHAT_MODEL,
      prompt: chat.question,
    });
    answer = text;
  } catch {
    // The AI failed: nothing is saved (FLU-86).
    return new Response(null, { status: 500 });
  }

  await logChat({ ...chat, answer });
  return Response.json({ answer });
}

// Saves the question and answer to chat_log (FLU-86). A failed save is
// logged on the server but never stops the visitor getting their answer.
async function logChat(chat: Chat & { answer: string }) {
  const url = process.env.SUPABASE_URL;
  const secretKey = process.env.SUPABASE_SECRET_KEY;
  if (!url || !secretKey) {
    console.error(
      "POST /api/chat: SUPABASE_URL and SUPABASE_SECRET_KEY are required to save chat_log",
    );
    return;
  }

  try {
    const supabase = createClient(url, secretKey, {
      auth: { persistSession: false },
    });
    await saveChatLog(supabase, {
      ...chat,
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

  const { question, pageLanguage, conversationId } = body as {
    question?: unknown;
    pageLanguage?: unknown;
    conversationId?: unknown;
  };
  if (typeof question !== "string") return null;
  if (!question.trim() || question.length > MAX_QUESTION_LENGTH) return null;
  if (pageLanguage !== "en" && pageLanguage !== "es") return null;

  return {
    question,
    pageLanguage,
    // The window always sends one; a fresh random ID keeps the row
    // saveable if it ever doesn't.
    conversationId:
      typeof conversationId === "string" && UUID.test(conversationId)
        ? conversationId
        : crypto.randomUUID(),
  };
}
