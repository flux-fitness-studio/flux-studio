// @vitest-environment node
// Tests for searchContent: a question → its embedding → the closest rows.
//
// TODO (FLU-99), Step 4: write these once the chat works for real.
// Fake both outside services, so the tests are free and never need Wi-Fi:
// - embed: copy how loadFaq.test.ts fakes it (vi.hoisted + vi.mock("./embed")),
//   and make it answer with one small embedding: [[0.1, 0.2]]
// - supabase: only rpc is used, so a small object is enough:
//     const rpc = vi.fn();
//     const supabase = { rpc } as unknown as SupabaseClient;
//   and make it answer like Supabase does: { data: [...], error: null }
// To start one: delete .todo and add a function as the second argument.
import { describe, it } from "vitest";

describe("searchContent", () => {
  // embed got ["Where are you?"] and "search_query".
  it.todo("embeds the question as a search query");

  // rpc got "match_content_embeddings", the embedding and MATCH_COUNT.
  it.todo("asks the database for the closest rows");

  it.todo("returns the rows in the order the database sent them");

  // rpc answers { data: null, error: { message: "database is down" } }.
  // Use: await expect(searchContent(...)).rejects...
  it.todo("throws when the search fails");
});
