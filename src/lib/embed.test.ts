// @vitest-environment node
// Tests for embed(): texts in, one embedding per text out, always with the
// same model (the loader and the chat must match, or the search breaks).
import { beforeEach, describe, expect, it, vi } from "vitest";

// A fake AI SDK, so the tests never call the real gateway (no cost, same
// numbers every time).
const { embedMany } = vi.hoisted(() => ({ embedMany: vi.fn() }));
vi.mock("ai", () => ({ embedMany }));

import { embed, EMBEDDING_MODEL } from "./embed";

beforeEach(() => {
  embedMany.mockReset();
  embedMany.mockResolvedValue({
    embeddings: [
      [0.1, 0.2],
      [0.3, 0.4],
    ],
  });
});

describe("embed", () => {
  it("returns one embedding per text, in the same order", async () => {
    expect(
      await embed(
        ["What time do you open?", "¿A qué hora abren?"],
        "search_document",
      ),
    ).toEqual([
      [0.1, 0.2],
      [0.3, 0.4],
    ]);
  });

  it("sends every text in one call", async () => {
    await embed(
      ["What time do you open?", "¿A qué hora abren?"],
      "search_document",
    );
    expect(embedMany).toHaveBeenCalledTimes(1);
    expect(embedMany).toHaveBeenCalledWith(
      expect.objectContaining({
        values: ["What time do you open?", "¿A qué hora abren?"],
      }),
    );
  });

  // Changing the model means reloading all content (DECISIONS.md).
  it("always uses Cohere Embed v4.0", async () => {
    await embed(["Where is the studio?"], "search_query");
    expect(EMBEDDING_MODEL).toBe("cohere/embed-v4.0");
    expect(embedMany).toHaveBeenCalledWith(
      expect.objectContaining({ model: "cohere/embed-v4.0" }),
    );
  });

  // Cohere embeds content and questions differently, so the search matches a
  // question to the content that answers it. Left out, the Gateway uses
  // "search_query" for everything, so embed() always passes it on.
  it.each(["search_document", "search_query"] as const)(
    "passes the input type %s on to Cohere",
    async (inputType) => {
      await embed(["Where is the studio?"], inputType);
      expect(embedMany).toHaveBeenCalledWith(
        expect.objectContaining({
          providerOptions: { cohere: { inputType } },
        }),
      );
    },
  );

  // The caller decides what an outage means (the route returns 500; the
  // loader stops and saves nothing).
  it("passes an AI failure on to the caller", async () => {
    embedMany.mockRejectedValue(new Error("gateway down"));
    await expect(
      embed(["Where is the studio?"], "search_query"),
    ).rejects.toThrow("gateway down");
  });
});
