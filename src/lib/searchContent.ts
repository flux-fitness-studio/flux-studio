// searchContent: finds the studio content that best matches a visitor's
// question (FLU-99), so the AI answers from real content instead of guessing.
// - In: the Supabase connection and the question
// - Out: the 5 closest rows, best match first
//
// Embedding: a text turned into numbers that stand for its meaning. Texts with
// similar meanings get similar numbers, and that's how the search works.
//
// TODO (FLU-99), Step 1:
// [ ] Turn the question into an embedding. embed.ts does this; read its
//     comments to pick the right input type for a question.
// [ ] Run the database's search function, match_content_embeddings, with
//     supabase.rpc(). Its file in supabase/migrations/ shows what it takes
//     and what it returns.
// [ ] Give the rows a TypeScript type.
// [ ] If Supabase returns an error, throw it (chatLog.ts does the same).
//
// Tests: searchContent.test.ts
// Docs: https://supabase.com/docs/reference/javascript/rpc
