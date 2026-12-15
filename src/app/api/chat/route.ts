// POST /api/chat: the chat window sends { question, pageLanguage }
// and gets { answer } back. Any error status makes the window show chat.error.
// (FLU-82) Search and buildPrompt join when their pieces land.
// Docs: node_modules/next/dist/docs/01-app/01-getting-started/15-route-handlers.md
import { generateText } from "ai";

export async function POST(request: Request) {
  const { question } = await request.json();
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
