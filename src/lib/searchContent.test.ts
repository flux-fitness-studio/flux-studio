// @vitest-environment node
// Tests for searchContent (FLU-99), for once it works (Step 4).
// Fake embed and Supabase, so the tests never call the real ones:
// loadFaq.test.ts shows how.
import { describe, it } from "vitest";

describe("searchContent", () => {
  it.todo("embeds the question as a search query");
  it.todo("asks the database for the 5 closest rows");
  it.todo("returns the rows, best match first");
  it.todo("throws when the search fails");
});
