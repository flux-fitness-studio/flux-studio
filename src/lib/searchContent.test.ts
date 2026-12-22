// @vitest-environment node
// Tests for searchContent (FLU-99): the question → an embedding → the 5
// closest rows from Supabase's match_content_embeddings.
// Fake embed and Supabase, so the tests never call the real ones (no cost,
// same result every time), like loadContent.test.ts.
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";

const { embed, rpc } = vi.hoisted(() => ({ embed: vi.fn(), rpc: vi.fn() }));
vi.mock("./embed", () => ({ embed }));
const supabase = { rpc } as unknown as SupabaseClient;

import { MATCH_COUNT, searchContent, type ContentMatch } from "./searchContent";

// A tiny fake embedding (real ones have 1536 numbers).
const questionEmbedding = [0.1, 0.2, 0.3];

// Two rows the way the database sends them, best match first.
const rows: ContentMatch[] = [
  {
    id: 11,
    source_id: "faq-1",
    source_type: "faq",
    language: "en",
    title: "TEST FAQ TITLE",
    content: "TEST FAQ CONTENT",
    similarity: 0.82,
  },
  {
    id: 12,
    source_id: "studio",
    source_type: "studio",
    language: "es",
    title: null,
    content: "TEST STUDIO CONTENT",
    similarity: 0.61,
  },
];

// Every test starts with embed and the search working.
beforeEach(() => {
  vi.clearAllMocks();
  embed.mockResolvedValue([questionEmbedding]);
  rpc.mockResolvedValue({ data: rows, error: null });
});

describe("searchContent", () => {
  it("embeds the question as a search query", async () => {
    await searchContent(supabase, "TEST QUESTION");
    expect(embed).toHaveBeenCalledTimes(1);
    expect(embed).toHaveBeenCalledWith(["TEST QUESTION"], "search_query");
  });

  it("asks the database for the 8 closest rows", async () => {
    await searchContent(supabase, "TEST QUESTION");
    expect(MATCH_COUNT).toBe(8);
    expect(rpc).toHaveBeenCalledTimes(1);
    expect(rpc).toHaveBeenCalledWith("match_content_embeddings", {
      query_embedding: questionEmbedding,
      match_count: 8,
    });
  });

  // The database sorts them; searchContent keeps its order.
  it("returns the rows, best match first", async () => {
    expect(await searchContent(supabase, "TEST QUESTION")).toEqual(rows);
  });

  it("returns no rows when the database has none", async () => {
    rpc.mockResolvedValue({ data: null, error: null });
    expect(await searchContent(supabase, "TEST QUESTION")).toEqual([]);
  });

  it("throws when the search fails", async () => {
    const error = { message: "TEST SEARCH FAILED" };
    rpc.mockResolvedValue({ data: null, error });
    await expect(searchContent(supabase, "TEST QUESTION")).rejects.toBe(error);
  });

  // An AI Gateway outage: the database is never asked.
  it("throws without searching when the embedding fails", async () => {
    embed.mockRejectedValue(new Error("TEST GATEWAY DOWN"));
    await expect(searchContent(supabase, "TEST QUESTION")).rejects.toThrow(
      "TEST GATEWAY DOWN",
    );
    expect(rpc).not.toHaveBeenCalled();
  });
});
