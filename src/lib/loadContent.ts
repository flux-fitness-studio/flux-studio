// loadContent: copies the studio's content from Sanity into Supabase's
// content_embeddings, so the chat can search it (FLU-85).
//   1. Get everything from Sanity       (sanity/contentForSearch.ts)
//   2. Turn it into chunks, EN and ES   (contentChunks.ts)
//   3. Embed every chunk                (embed.ts)
//   4. Save the rows
//   5. Remove the rows of entries that are no longer in Sanity
// Only step 2 is different for each content type.
// Running it again updates the same rows instead of adding new ones: a row is
// one Sanity ID in one language (the table's unique (source_id, language)).
// The row ids stay the same too, so chat_log keeps pointing at the right rows.
// Run it with: npx tsx --env-file=.env.local scripts/load-content.ts
import type { SupabaseClient } from "@supabase/supabase-js";
import { contentToChunks } from "./contentChunks";
import { embed } from "./embed";
import { getContentForSearch } from "./sanity/contentForSearch";

// Loads everything and returns how many rows were saved.
export async function loadContent(supabase: SupabaseClient): Promise<number> {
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
