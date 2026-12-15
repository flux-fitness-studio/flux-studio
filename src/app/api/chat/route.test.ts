// @vitest-environment node
// Tests for POST /api/chat: the chat window sends { question, pageLanguage }
// and gets { answer } back. Any error status makes the window show chat.error.
import { beforeEach, describe, expect, it, vi } from "vitest";

// A fake AI, so tests never call the real gateway (no cost, same answer
// every time).
const { generateText } = vi.hoisted(() => ({ generateText: vi.fn() }));
vi.mock("ai", () => ({ generateText }));

import { POST } from "./route";

// Builds the request the chat window sends.
function ask(body: unknown) {
  return new Request("http://localhost/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

// Every test starts with the AI answering.
beforeEach(() => {
  generateText.mockReset();
  generateText.mockResolvedValue({ text: "We open at 6am." });
});

describe("POST /api/chat", () => {
  it("rejects an empty question", async () => {
    const res = await POST(ask({ question: "", pageLanguage: "en" }));
    expect(res.status).toBe(400);
    expect(generateText).not.toHaveBeenCalled();
  });

  it("answers a real question", async () => {
    const res = await POST(
      ask({ question: "What time do you open?", pageLanguage: "en" }),
    );
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ answer: "We open at 6am." });
  });

  // An AI outage: the window shows chat.error for any error status.
  it("returns an error when the AI fails", async () => {
    generateText.mockRejectedValue(new Error("gateway down"));
    const res = await POST(
      ask({ question: "What time do you open?", pageLanguage: "en" }),
    );
    expect(res.status).toBe(500);
  });
});
