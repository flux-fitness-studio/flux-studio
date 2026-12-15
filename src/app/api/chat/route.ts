// POST /api/chat: the chat window sends { question, pageLanguage }
// and gets { answer } back. Any error status makes the window show chat.error.
// (FLU-82) Search and buildPrompt join when their pieces land; the
// per-visitor limit and spending cap (FLU-87) join after that.
// Docs: node_modules/next/dist/docs/01-app/01-getting-started/15-route-handlers.md
import { generateText } from "ai";

// Long enough for any real question (most are under 200), short enough to
// stop pasted essays from costing AI credit.
const MAX_QUESTION_LENGTH = 500;

export async function POST(request: Request) {
  const question = await readQuestion(request);
  if (!question) return new Response(null, { status: 400 });

  try {
    const { text } = await generateText({
      model: "google/gemini-2.5-flash-lite",
      prompt: question,
    });
    return Response.json({ answer: text });
  } catch {
    return new Response(null, { status: 500 });
  }
}

// The question, or null if the request is the sender's mistake (broken
// JSON, no question, blank, not text, or too long).
async function readQuestion(request: Request): Promise<string | null> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return null;
  }
  if (typeof body !== "object" || body === null) return null;

  const { question } = body as { question?: unknown };
  if (typeof question !== "string") return null;
  if (!question.trim() || question.length > MAX_QUESTION_LENGTH) return null;
  return question;
}
