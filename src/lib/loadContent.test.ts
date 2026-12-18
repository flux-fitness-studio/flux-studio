// @vitest-environment node
// Tests for the loader: Sanity content → English and Spanish rows with their
// embeddings → saved in Supabase's content_embeddings. The converters have
// their own tests in contentChunks.test.ts.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";

// Fakes for Sanity, the AI and Supabase, so the tests never touch the real
// services and run the same on every laptop and in CI.
// Removing is a chain: delete() → not(), and not() gives the result.
const { getContentForSearch, embed, upsert, remove, removeNot, from } =
  vi.hoisted(() => {
    const upsert = vi.fn();
    const removeNot = vi.fn();
    const remove = vi.fn(() => ({ not: removeNot }));
    return {
      getContentForSearch: vi.fn(),
      embed: vi.fn(),
      upsert,
      remove,
      removeNot,
      from: vi.fn(() => ({ upsert, delete: remove })),
    };
  });
vi.mock("./sanity/contentForSearch", () => ({ getContentForSearch }));
vi.mock("./embed", () => ({ embed }));
const supabase = { from } as unknown as SupabaseClient;

import { loadContent } from "./loadContent";

const dropIn = {
  _id: "faq-1",
  questionEn: "Can I drop in?",
  answerEn: "Yes, drop-ins are welcome.",
  questionEs: "¿Puedo tomar una clase suelta?",
  answerEs: "Sí, son bienvenidas.",
};
const sofi = { _id: "coach-1", name: "Sofi", classes: ["Bike & Beats"] };
const nothing = {
  faqs: [],
  studio: null,
  classes: [],
  coaches: [],
  about: null,
  classesSection: null,
  coachesSection: null,
};

// Every test starts with a FAQ and a coach in Sanity, the AI answering with one small
// fake embedding per text, and Supabase saving without errors.
beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-15T12:00:00Z"));
  getContentForSearch.mockResolvedValue({
    ...nothing,
    faqs: [dropIn],
    coaches: [sofi],
  });
  embed.mockImplementation(async (texts: string[]) =>
    texts.map((_, i) => [i, i]),
  );
  upsert.mockResolvedValue({ error: null });
  removeNot.mockResolvedValue({ error: null });
});

afterEach(() => {
  vi.useRealTimers();
});

describe("loadContent", () => {
  it("embeds every text in one call, in order, as documents", async () => {
    await loadContent(supabase);
    expect(embed).toHaveBeenCalledTimes(1);
    expect(embed).toHaveBeenCalledWith(
      [
        "Can I drop in?\nYes, drop-ins are welcome.",
        "¿Puedo tomar una clase suelta?\nSí, son bienvenidas.",
        "Sofi is a coach at Flux Fitness Studio. Classes: Bike & Beats.",
        "Sofi es coach en Flux Fitness Studio. Clases: Bike & Beats.",
      ],
      "search_document",
    );
  });

  it("saves each chunk with its own embedding and the time", async () => {
    await loadContent(supabase);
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
      source_id: "coach-1",
      source_type: "coach",
      language: "es",
      updated_at: "2026-12-15T12:00:00.000Z",
    });
  });

  // Running the loader again updates the same rows instead of adding new ones.
  it("updates a row that's already saved (one per entry and language)", async () => {
    await loadContent(supabase);
    expect(upsert).toHaveBeenCalledWith(expect.any(Array), {
      onConflict: "source_id,language",
    });
  });

  // chat_log saves the ids of the rows behind each answer, so they must never
  // change. This fake upsert works like the real table: a row that's already
  // there (same onConflict columns) keeps its id, and a new one gets the next.
  it("keeps the same rows and ids when it runs twice, with a newer date", async () => {
    type Row = Record<string, unknown> & { id: number; updated_at: string };
    const table = new Map<string, Row>();
    upsert.mockImplementation(
      async (rows: Omit<Row, "id">[], options: { onConflict: string }) => {
        for (const row of rows) {
          const key = options.onConflict
            .split(",")
            .map((column) => row[column])
            .join(" ");
          const id = table.get(key)?.id ?? table.size + 1;
          table.set(key, { ...row, id } as Row);
        }
        return { error: null };
      },
    );

    await loadContent(supabase);
    const first = [...table.values()];
    vi.setSystemTime(new Date("2026-12-16T12:00:00Z"));
    await loadContent(supabase);
    const second = [...table.values()];

    expect(first).toHaveLength(4);
    expect(second.map((row) => row.id)).toEqual(first.map((row) => row.id));
    for (const row of first) {
      expect(row.updated_at).toBe("2026-12-15T12:00:00.000Z");
    }
    for (const row of second) {
      expect(row.updated_at).toBe("2026-12-16T12:00:00.000Z");
    }
  });

  it("returns how many rows it saved", async () => {
    expect(await loadContent(supabase)).toBe(4);
  });

  // An entry deleted in Sanity must not stay searchable (the chat could quote
  // an old answer).
  it("removes the rows of entries that are no longer in Sanity", async () => {
    await loadContent(supabase);
    expect(remove).toHaveBeenCalledTimes(1);
    expect(removeNot).toHaveBeenCalledWith(
      "source_id",
      "in",
      '("faq-1","coach-1")',
    );
  });

  // Nothing at all = a wrong setting, not an empty studio.
  it("stops and changes nothing when Sanity returns no content", async () => {
    getContentForSearch.mockResolvedValue(nothing);
    await expect(loadContent(supabase)).rejects.toThrow(
      "Sanity returned no content",
    );
    expect(embed).not.toHaveBeenCalled();
    expect(upsert).not.toHaveBeenCalled();
    expect(remove).not.toHaveBeenCalled();
  });

  // Save first, so a failure never leaves the table empty.
  it("saves before it removes", async () => {
    await loadContent(supabase);
    expect(upsert.mock.invocationCallOrder[0]).toBeLessThan(
      remove.mock.invocationCallOrder[0],
    );
  });

  // Supabase usually returns problems (like a wrong key) instead of throwing.
  it("fails loudly when Supabase can't save, and removes nothing", async () => {
    upsert.mockResolvedValue({ error: { message: "Invalid API key" } });
    await expect(loadContent(supabase)).rejects.toThrow(
      "Saving the content failed: Invalid API key",
    );
    expect(remove).not.toHaveBeenCalled();
  });

  it("fails loudly when Supabase can't remove", async () => {
    removeNot.mockResolvedValue({ error: { message: "Invalid API key" } });
    await expect(loadContent(supabase)).rejects.toThrow(
      "Removing deleted content failed: Invalid API key",
    );
  });

  it("saves and removes nothing when the AI fails", async () => {
    embed.mockRejectedValue(new Error("gateway down"));
    await expect(loadContent(supabase)).rejects.toThrow("gateway down");
    expect(upsert).not.toHaveBeenCalled();
    expect(remove).not.toHaveBeenCalled();
  });
});
