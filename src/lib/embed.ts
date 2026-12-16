// embed(): turns texts into embeddings (1536 numbers each) with Cohere,
// through the Vercel AI Gateway. Used in two places: the loader (content
// in) and POST /api/chat (the visitor's question). Both must use the same
// model, or the search can't compare them (DECISIONS.md).
import { embedMany } from "ai";

export const EMBEDDING_MODEL = "cohere/embed-v4.0";

export async function embed(texts: string[]): Promise<number[][]> {
  const { embeddings } = await embedMany({
    model: EMBEDDING_MODEL,
    values: texts,
  });
  return embeddings;
}
