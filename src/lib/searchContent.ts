// searchContent: finds the studio content that best matches a visitor's
// question (FLU-99). POST /api/chat calls it before asking the AI, so the AI
// answers from our real content instead of guessing.
//
// The whole journey of one question ("you are here" = this file):
//
//   chat window → POST /api/chat
//     1. embed the question ─────┐ you are here
//     2. search our content ─────┘
//     3. build the prompt (rules + facts + question)
//     4. ask the AI
//     5. save to chat_log
//   → { answer } → chat window
//
// New words:
// - Embedding: a text turned into a list of 1536 numbers that stand for its
//   MEANING. "Where are you?" and "Where is the studio?" share few words, but
//   their numbers are close. That's how the search finds the right row.
// - content_embeddings: our Supabase table of studio content. Each row has a
//   text and its embedding, in English or Spanish (src/lib/loadFaq.ts fills it).
// - rpc: how supabase-js runs a function that lives inside the database. Like
//   calling an API route, but the "route" is a SQL function.
//
// TODO (FLU-99), Step 1: build searchContent in this file.
//
// [ ] 1a. Write the function. Copy this first line:
//
//         export async function searchContent(
//           supabase: SupabaseClient,
//           question: string,
//         ): Promise<ContentMatch[]> {
//
//         It needs two imports:
//         - embed, from "./embed"
//         - type SupabaseClient, from "@supabase/supabase-js"
//           (src/lib/chatLog.ts imports it the same way)
//
// [ ] 1b. Turn the question into an embedding with embed() (src/lib/embed.ts):
//         - It takes a LIST of texts, so pass [question].
//         - The second argument is "search_query", because this is a question.
//           (The loader uses "search_document", because that's content.)
//         - It returns a LIST of embeddings, so take the first one:
//           const [queryEmbedding] = await embed(...)
//
// [ ] 1c. Run the search in the database:
//         supabase.rpc("match_content_embeddings", { ... }) with:
//         - query_embedding: the embedding from 1b
//         - match_count: MATCH_COUNT (below)
//         It gives back { data, error }, like the insert in chatLog.ts.
//         The SQL, if you're curious: the newest file in supabase/migrations/.
//
// [ ] 1d. If there's an error, throw it. Supabase doesn't throw by itself, so
//         without this a broken search would look like "nothing found".
//
// [ ] 1e. Return data (the rows, best match first). TypeScript doesn't know
//         their shape, so add: data as ContentMatch[]
//
// Then go to Step 2 in src/app/api/chat/route.ts.
// Tests: searchContent.test.ts (after it works: Sprint 2 builds first).
// Docs: https://supabase.com/docs/reference/javascript/rpc

// How many rows to ask for: enough to include the right one, few enough to
// keep the prompt short.
export const MATCH_COUNT = 5;

// One row the search gives back. These names come from the SQL function.
export type ContentMatch = {
  id: number; // the row's id: goes into chat_log, so we know what was used
  source_id: string; // the entry's ID in Sanity
  source_type: string; // "faq" for now; classes, coaches… come with FLU-85
  language: "en" | "es";
  title: string | null;
  content: string; // the text the AI reads
  similarity: number; // how close it is to the question: higher is closer
};
