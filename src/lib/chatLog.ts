// chatLog: saves one question and answer to chat_log (FLU-86).
// POST /api/chat calls saveChatLog() after the AI answers.
// Only these six fields are ever written; no separate names, emails, phone numbers or IP metadata is collected.
import type { SupabaseClient } from "@supabase/supabase-js";

export type ChatLogEntry = {
  conversationId: string; // random per chat, sent by the chat window
  pageLanguage: "en" | "es";
  question: string;
  answer: string;
  embeddingIds: number[]; // the content_embeddings rows the answer used
  model: string; // e.g. "google/gemini-2.5-flash-lite"
};

export async function saveChatLog(
  supabase: SupabaseClient,
  entry: ChatLogEntry,
): Promise<void> {
  const { error } = await supabase.from("chat_log").insert({
    conversation_id: entry.conversationId,
    page_language: entry.pageLanguage,
    question: entry.question,
    answer: entry.answer,
    embedding_ids: entry.embeddingIds,
    model: entry.model,
  });
  if (error) throw error;
}
