// @vitest-environment node
// Tests for POST /api/chat: the chat window sends { question, pageLanguage }
// and gets { answer } back. Any error status makes the window show chat.error.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// A fake AI, so tests never call the real gateway (no cost, same answer
// every time).
const { generateText } = vi.hoisted(() => ({ generateText: vi.fn() }));
vi.mock("ai", () => ({ generateText }));

// A fake save to chat_log, so tests never touch the real database (FLU-86).
const { saveChatLog } = vi.hoisted(() => ({ saveChatLog: vi.fn() }));
vi.mock("@/lib/chatLog", () => ({ saveChatLog }));
vi.mock("@supabase/supabase-js", () => ({ createClient: vi.fn(() => ({})) }));

// Fake limit checks and spend tracking, so tests never touch the database
// (FLU-87). The real messages and cost estimate are kept.
const { checkLimits, recordSpend } = vi.hoisted(() => ({
  checkLimits: vi.fn(),
  recordSpend: vi.fn(),
}));
vi.mock("@/lib/usageLimits", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/usageLimits")>()),
  checkLimits,
  recordSpend,
}));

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

// Every test starts with the AI answering and saving working.
beforeEach(() => {
  generateText.mockReset();
  generateText.mockResolvedValue({
    text: "We open at 6am.",
    usage: { inputTokens: 1000, outputTokens: 500 },
  });
  saveChatLog.mockReset();
  saveChatLog.mockResolvedValue(undefined);
  checkLimits.mockReset();
  checkLimits.mockResolvedValue({ allowed: true });
  recordSpend.mockReset();
  recordSpend.mockResolvedValue(undefined);
  vi.stubEnv("SUPABASE_URL", "https://example.supabase.co");
  vi.stubEnv("SUPABASE_SECRET_KEY", "test-key");
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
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

  it("rejects an unknown page language", async () => {
    await expectRejected(ask({ question: "Hola", pageLanguage: "fr" }));
  });
});

// FLU-86: every answered question is saved to chat_log.
describe("POST /api/chat saving to chat_log", () => {
  const conversationId = "3f1c2a9e-1b2c-4d5e-8f90-123456789abc";

  it("saves one row with all six fields after answering", async () => {
    const res = await POST(
      ask({
        question: "When is Bike & Beats?",
        pageLanguage: "es",
        conversationId,
      }),
    );
    expect(res.status).toBe(200);
    expect(saveChatLog).toHaveBeenCalledTimes(1);
    expect(saveChatLog).toHaveBeenCalledWith(expect.anything(), {
      conversationId,
      pageLanguage: "es",
      question: "When is Bike & Beats?",
      answer: "We open at 6am.",
      embeddingIds: [],
      model: "google/gemini-2.5-flash-lite",
    });
  });

  it("saves nothing and returns an error when the AI fails", async () => {
    generateText.mockRejectedValue(new Error("gateway down"));
    const res = await POST(
      ask({
        question: "When is Bike & Beats?",
        pageLanguage: "en",
        conversationId,
      }),
    );
    expect(res.status).toBe(500);
    expect(saveChatLog).not.toHaveBeenCalled();
  });

  it("still answers if saving fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    saveChatLog.mockRejectedValue(new Error("database is down"));
    const res = await POST(
      ask({
        question: "When is Bike & Beats?",
        pageLanguage: "en",
        conversationId,
      }),
    );
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ answer: "We open at 6am." });
  });

  it("uses a fresh random ID when the chat window sends none", async () => {
    await POST(ask({ question: "When is Bike & Beats?", pageLanguage: "en" }));
    const saved = saveChatLog.mock.calls[0][1] as { conversationId: string };
    expect(saved.conversationId).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
    );
  });
});

// FLU-87: the per-visitor limit and the monthly spending cap.
describe("POST /api/chat usage limits", () => {
  const conversationId = "3f1c2a9e-1b2c-4d5e-8f90-123456789abc";
  const visitorId = "9b2d7e10-4c3a-4f1e-9a87-abcdef012345";

  it("refuses a visitor over the hourly limit without calling the AI", async () => {
    checkLimits.mockResolvedValue({ allowed: false, reason: "visitor_limit" });
    const res = await POST(
      ask({ question: "Hola", pageLanguage: "es", conversationId }),
    );
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      answer:
        "Has hecho muchas preguntas en poco tiempo. Intenta de nuevo en un rato.",
      limited: "visitor_limit",
    });
    expect(generateText).not.toHaveBeenCalled();
    expect(saveChatLog).not.toHaveBeenCalled();
    expect(recordSpend).not.toHaveBeenCalled();
  });

  it("refuses at the monthly cap without calling the AI", async () => {
    checkLimits.mockResolvedValue({ allowed: false, reason: "monthly_cap" });
    const res = await POST(
      ask({ question: "Hello", pageLanguage: "en", conversationId }),
    );
    expect(res.status).toBe(200);
    expect((await res.json()).limited).toBe("monthly_cap");
    expect(generateText).not.toHaveBeenCalled();
  });

  it("returns an error without calling the AI if the limits can't be checked", async () => {
    checkLimits.mockRejectedValue(new Error("database is down"));
    const res = await POST(
      ask({ question: "Hello", pageLanguage: "en", conversationId }),
    );
    expect(res.status).toBe(500);
    expect(generateText).not.toHaveBeenCalled();
  });

  it("returns an error without calling the AI if Supabase isn't set up", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubEnv("SUPABASE_SECRET_KEY", "");
    const res = await POST(
      ask({ question: "Hello", pageLanguage: "en", conversationId }),
    );
    expect(res.status).toBe(500);
    expect(generateText).not.toHaveBeenCalled();
  });

  it("counts the visitor ID when the chat window sends one", async () => {
    await POST(
      ask({ question: "Hello", pageLanguage: "en", conversationId, visitorId }),
    );
    expect(checkLimits).toHaveBeenCalledWith(expect.anything(), visitorId);
  });

  it("counts the chat's own ID until the window sends a visitor ID", async () => {
    await POST(ask({ question: "Hello", pageLanguage: "en", conversationId }));
    expect(checkLimits).toHaveBeenCalledWith(expect.anything(), conversationId);
  });

  it("adds the answer's cost to the month's total", async () => {
    await POST(ask({ question: "Hello", pageLanguage: "en", conversationId }));
    // 1,000 tokens in at $0.10/M + 500 out at $0.40/M
    expect(recordSpend).toHaveBeenCalledWith(expect.anything(), 0.0003);
  });

  it("still answers if adding the cost fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    recordSpend.mockRejectedValue(new Error("database is down"));
    const res = await POST(
      ask({ question: "Hello", pageLanguage: "en", conversationId }),
    );
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ answer: "We open at 6am." });
  });
});

// FLU-99: the AI answers from the studio's content.
// TODO (FLU-99), Step 4: write these once the chat works for real.
// - Fake searchContent at the top of this file, the way saveChatLog is faked,
//   and make it answer with 1 or 2 rows in beforeEach. Without it, the tests
//   would call the real AI and database.
// - The older test "saves one row with all six fields" expects
//   embeddingIds: []. Change it to your fake rows' ids.
// - To start one: delete .todo and add a function as the second argument.
describe("POST /api/chat answering from our content", () => {
  // Look at what generateText was called with: its prompt has the fake rows'
  // text and the question.
  it.todo("gives the AI the content the search found, and the question");

  // The visitor's words never mix with our rules.
  it.todo("keeps the question out of the instructions");

  it.todo("saves the ids of the rows it used to chat_log");

  // searchContent rejects → 500, generateText and saveChatLog not called.
  it.todo("returns an error without calling the AI when the search fails");

  // For example over the hourly limit: a refused question costs nothing.
  it.todo("doesn't search when the visitor is over the limit");
});
