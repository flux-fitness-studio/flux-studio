// searchContent: finds the studio content that best matches a visitor's
// question (FLU-99), so the AI answers from real content instead of guessing.
// - In: the Supabase connection and the question
// - Out: the 8 closest rows, best match first
//
// Embedding: a text turned into numbers that stand for its meaning. Texts with
// similar meanings get similar numbers, and that's how the search works.
//
// 1. embed() turns the question into an embedding. "search_query": it's a
//    question, not content to be found (see embed.ts).
// 2. match_content_embeddings, the database's search function
//    (supabase/migrations/20261216173223_match_content_embeddings.sql),
//    compares it with every row, English and Spanish together, and returns
//    the closest ones, best match first.
//
// Tests: searchContent.test.ts
// Docs: https://supabase.com/docs/reference/javascript/rpc
import type { SupabaseClient } from "@supabase/supabase-js";
import { embed } from "./embed";

// How many rows the AI gets (FLU-113, docs/DECISIONS.md 2026-12-21): 8.
// Every FAQ is stored twice, in English and Spanish, and both versions often
// come back together, so 5 rows was often only about 3 different facts. 8
// leaves room for both languages of each match plus the rest (a class and its
// coach), and still keeps the prompt small.
export const MATCH_COUNT = 8;

// One row, the way match_content_embeddings returns it.
export type ContentMatch = {
  id: number; // the content_embeddings row, saved in chat_log.embedding_ids
  source_id: string; // the Sanity entry it came from
  source_type: string; // "faq", "class", "coach"…
  language: "en" | "es";
  title: string | null; // some content has no title
  content: string;
  similarity: number; // 1 is the same meaning, lower is further away
};

export async function searchContent(
  supabase: SupabaseClient,
  question: string,
): Promise<ContentMatch[]> {
  const [queryEmbedding] = await embed([question], "search_query");

  const { data, error } = await supabase.rpc("match_content_embeddings", {
    query_embedding: queryEmbedding,
    match_count: MATCH_COUNT,
  });
  // Thrown like chatLog.ts does, so the route can return its error.
  if (error) throw error;
  return (data ?? []) as ContentMatch[];
}
