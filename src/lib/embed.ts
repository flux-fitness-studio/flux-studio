// embed(): turns texts into embeddings (1536 numbers each) with Cohere,
// through the Vercel AI Gateway. Used in two places: the loader (content
// in) and POST /api/chat (the visitor's question). Both must use the same
// model, or the search can't compare them (DECISIONS.md).
import { embedMany } from "ai";

export const EMBEDDING_MODEL = "cohere/embed-v4.0";

// Cohere embeds a text differently depending on its role in the search:
// "search_document" for content we store (the loader), "search_query" for
// the visitor's question (the chat). Required, so every caller picks one:
// left out, the Gateway silently uses "search_query", even for content.
export type EmbedInputType = "search_document" | "search_query";

export async function embed(
  texts: string[],
  inputType: EmbedInputType,
): Promise<number[][]> {
  const { embeddings } = await embedMany({
    model: EMBEDDING_MODEL,
    values: texts,
    providerOptions: { cohere: { inputType } },
  });
  return embeddings;
}
