// loadContent: copies the studio's content from Sanity into Supabase's
// content_embeddings, so the chat can search it (FLU-85).
//   1. Get everything from Sanity       (sanity/contentForSearch.ts)
//   2. Turn it into chunks, EN and ES   (contentChunks.ts)
//   3. Embed every chunk                (embed.ts)
//   4. Save the rows
//   5. Remove the rows of entries that are no longer in Sanity
// Only step 2 is different for each content type.
// Two loads can run at once (the Sanity webhook fires on every publish, FLU-88).
// If an older one finished last, it would save its older copy over the newer
// one. So every load checks Sanity's fingerprint (each entry's ID and revision)
// before and after, and loads again if anything changed in between: the load
// that saves last always saves what's current.
// Running it again updates the same rows instead of adding new ones: a row is
// one Sanity ID in one language (the table's unique (source_id, language)).
// The row ids stay the same too, so chat_log keeps pointing at the right rows.
// Run it with: npx tsx --env-file=.env.local scripts/load-content.ts
import type { SupabaseClient } from "@supabase/supabase-js";
import { contentToChunks } from "./contentChunks";
import { embed } from "./embed";
import {
  getContentFingerprint,
  getContentForSearch,
} from "./sanity/contentForSearch";

// How many times to load again while Sanity keeps changing. After that, give
// up with an error: the webhook answers 500 and Sanity tries again later.
const MAX_TRIES = 3;

export type LoadResult = {
  rows: number; // how many rows were saved
  tries: number; // 1 unless Sanity changed while loading
};

// Loads everything, again if Sanity changed meanwhile (see the top).
export async function loadContent(
  supabase: SupabaseClient,
): Promise<LoadResult> {
  let before = await getContentFingerprint();
  for (let tries = 1; tries <= MAX_TRIES; tries++) {
    const rows = await loadOnce(supabase);
    const after = await getContentFingerprint();
    if (after === before) return { rows, tries };
    before = after;
  }
  throw new Error(
    `Sanity kept changing during ${MAX_TRIES} loads, so the result may be out of date. Run it again.`,
  );
}

// One load: everything from Sanity → chunks → embeddings → saved, then the
// rows of deleted entries removed. Returns how many rows were saved.
async function loadOnce(supabase: SupabaseClient): Promise<number> {
  const chunks = contentToChunks(await getContentForSearch());

  // Nothing at all means something is wrong (like the wrong dataset), not that
  // the studio deleted everything. Stop, so step 5 can't empty the table.
  if (chunks.length === 0) {
    throw new Error("Sanity returned no content, so nothing was changed.");
  }

  // One call for all the texts; embeddings[i] belongs to chunks[i].
  // "search_document": this is content to be found, not a question.
  const embeddings = await embed(
    chunks.map((chunk) => chunk.content),
    "search_document",
  );
  // The table's default only fills updated_at on insert, so set it here.
  const updatedAt = new Date().toISOString();
  const rows = chunks.map((chunk, i) => ({
    ...chunk,
    embedding: embeddings[i],
    updated_at: updatedAt,
  }));

  const { error } = await supabase
    .from("content_embeddings")
    .upsert(rows, { onConflict: "source_id,language" });
  if (error) throw new Error(`Saving the content failed: ${error.message}`);

  // Only after saving: if anything above fails, nothing is removed, so the
  // table can have old extras for a while but is never left empty.
  await removeDeleted(
    supabase,
    chunks.map((chunk) => chunk.source_id),
  );
  return rows.length;
}

// Removes every row whose Sanity ID isn't in keepIds: entries that were
// deleted or unpublished, so the chat can't quote them.
async function removeDeleted(
  supabase: SupabaseClient,
  keepIds: string[],
): Promise<void> {
  // Each ID is there twice (EN and ES); a Set keeps one of each.
  // PostgREST's "not in" list: ("id-1","id-2"). The quotes keep IDs with
  // dots or dashes together.
  const ids = [...new Set(keepIds)].map((id) => `"${id}"`).join(",");
  const { error } = await supabase
    .from("content_embeddings")
    .delete()
    .not("source_id", "in", `(${ids})`);
  if (error)
    throw new Error(`Removing deleted content failed: ${error.message}`);
}
