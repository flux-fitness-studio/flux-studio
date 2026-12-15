// Loads every FAQ from Sanity into Supabase for the chat's search (FLU-82).
// Run it by hand after FAQs change (later, the Sanity webhook does this):
//   npx tsx --env-file=.env.local scripts/load-faq.ts
// It writes to whichever Supabase project SUPABASE_URL points at.
import { createClient } from "@supabase/supabase-js";
import { loadFaq } from "../src/lib/loadFaq";

async function main() {
  const url = process.env.SUPABASE_URL;
  const secretKey = process.env.SUPABASE_SECRET_KEY;
  if (!url || !secretKey) {
    throw new Error("SUPABASE_URL and SUPABASE_SECRET_KEY must be set.");
  }

  const supabase = createClient(url, secretKey, {
    auth: { persistSession: false },
  });
  const count = await loadFaq(supabase);
  console.log(`Saved ${count} FAQ rows to content_embeddings.`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
