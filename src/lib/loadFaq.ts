// loadFaq: copies every FAQ from Sanity into Supabase's content_embeddings,
// so the chat can search it. Each FAQ becomes 2 rows (English and Spanish),
// each holding the text (what the AI reads) and its embedding (how the
// search finds it).
// Running it again updates the same rows instead of adding new ones: a row is
// one Sanity ID in one language (the table's unique (source_id, language)).
// FAQs deleted in Sanity are removed too, so the chat can't quote them.
// Run it with: npx tsx --env-file=.env.local scripts/load-faq.ts
import type { SupabaseClient } from "@supabase/supabase-js";
import { embed } from "./embed";
import { getFaqForSearch, type FaqForSearch } from "./sanity/faq";

// One row of content_embeddings, before its embedding is added.
export type ContentPiece = {
  source_id: string;
  source_type: "faq";
  language: "en" | "es";
  title: string;
  content: string;
};

// One FAQ → its English and Spanish pieces. The content is the question and
// the answer together, so a visitor's wording can match either one.
export function faqToPieces(faq: FaqForSearch): ContentPiece[] {
  return [
    {
      source_id: faq._id,
      source_type: "faq",
      language: "en",
      title: faq.questionEn,
      content: `${faq.questionEn}\n${faq.answerEn}`,
    },
    {
      source_id: faq._id,
      source_type: "faq",
      language: "es",
      title: faq.questionEs,
      content: `${faq.questionEs}\n${faq.answerEs}`,
    },
  ];
}

// Loads every FAQ, removes deleted ones, and returns how many rows were saved.
export async function loadFaq(supabase: SupabaseClient): Promise<number> {
  const faqs = await getFaqForSearch();
  const pieces = faqs.flatMap(faqToPieces);

  if (pieces.length > 0) {
    // One call for all the texts; embeddings[i] belongs to pieces[i].
    // "search_document": this is content to be found, not a question.
    const embeddings = await embed(
      pieces.map((piece) => piece.content),
      "search_document",
    );
    // The table's default only fills updated_at on insert, so set it here.
    const updatedAt = new Date().toISOString();
    const rows = pieces.map((piece, i) => ({
      ...piece,
      embedding: embeddings[i],
      updated_at: updatedAt,
    }));

    const { error } = await supabase
      .from("content_embeddings")
      .upsert(rows, { onConflict: "source_id,language" });
    if (error) throw new Error(`Saving the FAQ failed: ${error.message}`);
  }

  // Only after saving: if anything above fails, nothing is removed, so the
  // table can have old extras for a while but is never left empty.
  await removeDeletedFaqs(
    supabase,
    faqs.map((faq) => faq._id),
  );
  return pieces.length;
}

// Removes the FAQ rows whose Sanity ID isn't in keepIds (all FAQ rows when
// keepIds is empty). Other content types (classes, coaches…) are never touched.
async function removeDeletedFaqs(
  supabase: SupabaseClient,
  keepIds: string[],
): Promise<void> {
  let query = supabase
    .from("content_embeddings")
    .delete()
    .eq("source_type", "faq");
  if (keepIds.length > 0) {
    // PostgREST's "not in" list: ("id-1","id-2"). The quotes keep IDs with
    // dots or dashes in one piece.
    const list = keepIds.map((id) => `"${id}"`).join(",");
    query = query.not("source_id", "in", `(${list})`);
  }
  const { error } = await query;
  if (error) throw new Error(`Removing deleted FAQs failed: ${error.message}`);
}
