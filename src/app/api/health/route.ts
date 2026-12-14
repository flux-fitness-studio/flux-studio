// GET /api/health: can the chat answer right now? (FLU-82, for FLU-89)
// The chat button (ChatLauncher) asks this once when a page loads, and only
// shows when the reply is 200 with { ok: true }.
// Up only when all of these are true:
// - the Supabase URL and secret key are set (until launch, only on laptops
//   and in Vercel's Preview, so the live site keeps the chat hidden)
// - Supabase answers a tiny query
// - the AI is set up: AI_GATEWAY_API_KEY on a laptop, OIDC on Vercel
//   (settings only: it never calls the AI, because this runs on every page
//   load. If the AI fails, POST /api/chat returns an error and the chat
//   window shows its usual error message)
// It never says why it's down, so nothing leaks.
// Docs: node_modules/next/dist/docs/01-app/01-getting-started/15-route-handlers.md
import { createClient } from "@supabase/supabase-js";
import { connection } from "next/server";

export async function GET() {
  await connection();

  const url = process.env.SUPABASE_URL;
  const secretKey = process.env.SUPABASE_SECRET_KEY;
  // On Vercel, the AI Gateway logs in with OIDC (Vercel sets VERCEL=1).
  const aiAvailable =
    Boolean(process.env.AI_GATEWAY_API_KEY) || process.env.VERCEL === "1";
  if (!url || !secretKey || !aiAvailable) return down();

  try {
    const supabase = createClient(url, secretKey, {
      auth: { persistSession: false },
    });
    const { error } = await supabase
      .from("content_embeddings")
      .select("id")
      .limit(1);
    if (error) return down();
    return Response.json({ ok: true });
  } catch {
    return down();
  }
}

function down() {
  return Response.json(
    { ok: false },
    {
      status: 503,
    },
  );
}
