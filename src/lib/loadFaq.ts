// loadFaq: copies every FAQ from Sanity into Supabase's content_embeddings,
// so the chat can search it. Each FAQ becomes 2 rows (English and Spanish),
// each holding the text (what the AI reads) and its embedding (how the
// search finds it).
// Running it again updates the same rows instead of adding new ones: a row is
// one Sanity ID in one language (the table's unique (source_id, language)).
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

// Loads every FAQ and returns how many rows were saved.
export async function loadFaq(supabase: SupabaseClient): Promise<number> {
  const faqs = await getFaqForSearch();
  const pieces = faqs.flatMap(faqToPieces);
  if (pieces.length === 0) return 0;

  // One call for all the texts; embeddings[i] belongs to pieces[i].
  const embeddings = await embed(pieces.map((piece) => piece.content));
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
  return rows.length;
}
