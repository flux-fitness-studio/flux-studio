// @vitest-environment node
// Tests for the FAQ loader: Sanity FAQs → English and Spanish rows with their
// embeddings → saved in Supabase's content_embeddings.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";

// Fakes for Sanity, the AI and Supabase, so the tests never touch the real
// services and run the same on every laptop and in CI.
// Removing is a chain (delete → eq → not), then awaited, so the fake
// returns itself from each step and answers with deleteResult when awaited.
const {
  getFaqForSearch,
  embed,
  upsert,
  remove,
  deleteQuery,
  deleteResult,
  from,
} = vi.hoisted(() => {
  const upsert = vi.fn();
  const deleteResult: { error: { message: string } | null } = {
    error: null,
  };
  const deleteQuery = {
    eq: vi.fn(),
    not: vi.fn(),
    then: (resolve: (value: typeof deleteResult) => unknown) =>
      Promise.resolve(deleteResult).then(resolve),
  };
  const remove = vi.fn(() => deleteQuery);
  return {
    getFaqForSearch: vi.fn(),
    embed: vi.fn(),
    upsert,
    remove,
    deleteQuery,
    deleteResult,
    from: vi.fn(() => ({ upsert, delete: remove })),
  };
});
vi.mock("./sanity/faq", () => ({ getFaqForSearch }));
vi.mock("./embed", () => ({ embed }));
const supabase = { from } as unknown as SupabaseClient;

import { faqToPieces, loadFaq } from "./loadFaq";

const dropIn = {
  _id: "faq-1",
  questionEn: "Can I drop in?",
  answerEn: "Yes, drop-ins are welcome.",
  questionEs: "¿Puedo tomar una clase suelta?",
  answerEs: "Sí, son bienvenidas.",
};
const where = {
  _id: "faq-2",
  questionEn: "Where is the studio?",
  answerEn: "In Puerto Escondido.",
  questionEs: "¿Dónde está el estudio?",
  answerEs: "En Puerto Escondido.",
};

// Every test starts with 2 FAQs in Sanity, the AI answering with one small
// fake embedding per text, and Supabase saving without errors.
beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-15T12:00:00Z"));
  getFaqForSearch.mockResolvedValue([dropIn, where]);
  embed.mockImplementation(async (texts: string[]) =>
    texts.map((_, i) => [i, i]),
  );
  upsert.mockResolvedValue({ error: null });
  deleteQuery.eq.mockReturnValue(deleteQuery);
  deleteQuery.not.mockReturnValue(deleteQuery);
  deleteResult.error = null;
});

afterEach(() => {
  vi.useRealTimers();
});

describe("faqToPieces", () => {
  it("makes an English and a Spanish piece, each with the question and answer", () => {
    expect(faqToPieces(dropIn)).toEqual([
      {
        source_id: "faq-1",
        source_type: "faq",
        language: "en",
        title: "Can I drop in?",
        content: "Can I drop in?\nYes, drop-ins are welcome.",
      },
      {
        source_id: "faq-1",
        source_type: "faq",
        language: "es",
        title: "¿Puedo tomar una clase suelta?",
        content: "¿Puedo tomar una clase suelta?\nSí, son bienvenidas.",
      },
    ]);
  });
});

describe("loadFaq", () => {
  it("embeds every text in one call, in order, as documents", async () => {
    await loadFaq(supabase);
    expect(embed).toHaveBeenCalledTimes(1);
    expect(embed).toHaveBeenCalledWith(
      [
        "Can I drop in?\nYes, drop-ins are welcome.",
        "¿Puedo tomar una clase suelta?\nSí, son bienvenidas.",
        "Where is the studio?\nIn Puerto Escondido.",
        "¿Dónde está el estudio?\nEn Puerto Escondido.",
      ],
      "search_document",
    );
  });

  it("saves each piece with its own embedding and the time", async () => {
    await loadFaq(supabase);
    expect(from).toHaveBeenCalledWith("content_embeddings");
    const rows = upsert.mock.calls[0][0];
    expect(rows).toHaveLength(4);
    expect(rows.map((row: { embedding: number[] }) => row.embedding)).toEqual([
      [0, 0],
      [1, 1],
      [2, 2],
      [3, 3],
    ]);
    expect(rows[3]).toMatchObject({
      source_id: "faq-2",
      language: "es",
      updated_at: "2026-12-15T12:00:00.000Z",
    });
  });

  // Running the loader again updates the same rows instead of adding new ones.
  it("updates a row that's already saved (one per FAQ and language)", async () => {
    await loadFaq(supabase);
    expect(upsert).toHaveBeenCalledWith(expect.any(Array), {
      onConflict: "source_id,language",
    });
  });

  it("returns how many rows it saved", async () => {
    expect(await loadFaq(supabase)).toBe(4);
  });

  // A FAQ deleted in Sanity must not stay searchable (the chat could quote
  // an old answer).
  it("removes the rows of FAQs that are no longer in Sanity", async () => {
    await loadFaq(supabase);
    expect(remove).toHaveBeenCalledTimes(1);
    expect(deleteQuery.eq).toHaveBeenCalledWith("source_type", "faq");
    expect(deleteQuery.not).toHaveBeenCalledWith(
      "source_id",
      "in",
      '("faq-1","faq-2")',
    );
  });

  it("removes every FAQ row when Sanity has no FAQs", async () => {
    getFaqForSearch.mockResolvedValue([]);
    expect(await loadFaq(supabase)).toBe(0);
    expect(embed).not.toHaveBeenCalled();
    expect(upsert).not.toHaveBeenCalled();
    expect(deleteQuery.eq).toHaveBeenCalledWith("source_type", "faq");
    expect(deleteQuery.not).not.toHaveBeenCalled();
  });

  // Save first, so a failure never leaves the table without FAQs.
  it("saves before it removes", async () => {
    await loadFaq(supabase);
    expect(upsert.mock.invocationCallOrder[0]).toBeLessThan(
      remove.mock.invocationCallOrder[0],
    );
  });

  // Supabase usually returns problems (like a wrong key) instead of throwing.
  it("fails loudly when Supabase can't save, and removes nothing", async () => {
    upsert.mockResolvedValue({ error: { message: "Invalid API key" } });
    await expect(loadFaq(supabase)).rejects.toThrow(
      "Saving the FAQ failed: Invalid API key",
    );
    expect(remove).not.toHaveBeenCalled();
  });

  it("fails loudly when Supabase can't remove", async () => {
    deleteResult.error = { message: "Invalid API key" };
    await expect(loadFaq(supabase)).rejects.toThrow(
      "Removing deleted FAQs failed: Invalid API key",
    );
  });

  it("saves and removes nothing when the AI fails", async () => {
    embed.mockRejectedValue(new Error("gateway down"));
    await expect(loadFaq(supabase)).rejects.toThrow("gateway down");
    expect(upsert).not.toHaveBeenCalled();
    expect(remove).not.toHaveBeenCalled();
  });
});
