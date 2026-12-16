import { describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { saveChatLog, type ChatLogEntry } from "./chatLog";

// A pretend Supabase that records what was inserted, and can fail on demand.
function fakeSupabase({ fail = false } = {}) {
  const insert = vi.fn<
    (
      row: Record<string, unknown>,
    ) => Promise<{ error: { message: string } | null }>
  >(async () => ({
    error: fail ? { message: "database is down" } : null,
  }));
  const from = vi.fn(() => ({ insert }));
  return { supabase: { from } as unknown as SupabaseClient, from, insert };
}

const entry: ChatLogEntry = {
  conversationId: "3f1c2a9e-1b2c-4d5e-8f90-123456789abc",
  pageLanguage: "es",
  question: "¿Cuándo es Bike & Beats?",
  answer: "Los sábados a las 9am.",
  embeddingIds: [12, 15],
  model: "google/gemini-2.5-flash-lite",
};

describe("saveChatLog", () => {
  it("saves one row to chat_log with all six fields", async () => {
    const { supabase, from, insert } = fakeSupabase();
    await saveChatLog(supabase, entry);

    expect(from).toHaveBeenCalledWith("chat_log");
    expect(insert).toHaveBeenCalledTimes(1);
    expect(insert).toHaveBeenCalledWith({
      conversation_id: entry.conversationId,
      page_language: "es",
      question: entry.question,
      answer: entry.answer,
      embedding_ids: [12, 15],
      model: "google/gemini-2.5-flash-lite",
    });
  });

  it("never saves extra fields, even if the entry has them", async () => {
    const { supabase, insert } = fakeSupabase();
    const withExtras = { ...entry, ip: "203.0.113.7", email: "a@b.com" };
    await saveChatLog(supabase, withExtras as ChatLogEntry);

    const saved = insert.mock.calls[0][0];
    expect(Object.keys(saved).sort()).toEqual([
      "answer",
      "conversation_id",
      "embedding_ids",
      "model",
      "page_language",
      "question",
    ]);
  });

  it("throws if Supabase can't save the row", async () => {
    const { supabase } = fakeSupabase({ fail: true });
    await expect(saveChatLog(supabase, entry)).rejects.toBeTruthy();
  });
});
