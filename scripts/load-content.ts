// Loads the studio's content from Sanity into Supabase for the chat's search
// (FLU-85). The Sanity webhook (FLU-88, docs/SANITY_WEBHOOK.md) runs the same
// loader on every publish; run this by hand to load a database the webhook
// doesn't cover, or to reload after a failure:
//   npx tsx --env-file=.env.local scripts/load-content.ts
// It writes to whichever Supabase project SUPABASE_URL points at, and prints
// its address first.
import { createClient } from "@supabase/supabase-js";
import { loadContent } from "../src/lib/loadContent";

async function main() {
  const url = process.env.SUPABASE_URL;
  const secretKey = process.env.SUPABASE_SECRET_KEY;
  if (!url || !secretKey) {
    throw new Error("SUPABASE_URL and SUPABASE_SECRET_KEY must be set.");
  }
  console.log(`Loading into ${new URL(url).host}…`);

  const supabase = createClient(url, secretKey, {
    auth: { persistSession: false },
  });
  const { rows, tries } = await loadContent(supabase);
  const again =
    tries > 1 ? ` (loaded ${tries} times: Sanity changed meanwhile)` : "";
  console.log(`Saved ${rows} rows to content_embeddings.${again}`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
