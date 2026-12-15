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

// A body that isn't valid JSON at all.
function askRaw(body: string) {
  return new Request("http://localhost/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
  });
}

// Every test starts with the AI answering.
beforeEach(() => {
  generateText.mockReset();
  generateText.mockResolvedValue({ text: "We open at 6am." });
});

// A bad request is the sender's mistake: 400, and the AI is never called
// (so it costs nothing).
async function expectRejected(request: Request) {
  const res = await POST(request);
  expect(res.status).toBe(400);
  expect(generateText).not.toHaveBeenCalled();
}

describe("POST /api/chat", () => {
  it("rejects an empty question", async () => {
    await expectRejected(ask({ question: "", pageLanguage: "en" }));
  });

  it("rejects a question of only spaces", async () => {
    await expectRejected(ask({ question: "   ", pageLanguage: "en" }));
  });

  it("rejects a question that isn't text", async () => {
    await expectRejected(ask({ question: 42, pageLanguage: "en" }));
  });

  it("rejects a body that isn't valid JSON", async () => {
    await expectRejected(askRaw("{not json"));
  });

  it("rejects a body that isn't an object", async () => {
    await expectRejected(askRaw("null"));
  });

  // Stops pasted essays from costing AI credit.
  it("rejects a question over 500 characters", async () => {
    await expectRejected(
      ask({ question: "a".repeat(501), pageLanguage: "en" }),
    );
  });

  it("accepts a question of exactly 500 characters", async () => {
    const res = await POST(
      ask({ question: "a".repeat(500), pageLanguage: "en" }),
    );
    expect(res.status).toBe(200);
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
