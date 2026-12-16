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
      await embed(["What time do you open?", "¿A qué hora abren?"]),
    ).toEqual([
      [0.1, 0.2],
      [0.3, 0.4],
    ]);
  });

  it("sends every text in one call", async () => {
    await embed(["What time do you open?", "¿A qué hora abren?"]);
    expect(embedMany).toHaveBeenCalledTimes(1);
    expect(embedMany).toHaveBeenCalledWith(
      expect.objectContaining({
        values: ["What time do you open?", "¿A qué hora abren?"],
      }),
    );
  });

  // Changing the model means reloading all content (DECISIONS.md).
  it("always uses Cohere Embed v4.0", async () => {
    await embed(["Where is the studio?"]);
    expect(EMBEDDING_MODEL).toBe("cohere/embed-v4.0");
    expect(embedMany).toHaveBeenCalledWith(
      expect.objectContaining({ model: "cohere/embed-v4.0" }),
    );
  });

  // The caller decides what an outage means (the route returns 500; the
  // loader stops and saves nothing).
  it("passes an AI failure on to the caller", async () => {
    embedMany.mockRejectedValue(new Error("gateway down"));
    await expect(embed(["Where is the studio?"])).rejects.toThrow(
      "gateway down",
    );
  });
});
