// @vitest-environment node
// Tests for GET /api/health, the check the chat button (ChatLauncher) asks
// before it shows. Up = 200 { ok: true }; down = 503 { ok: false }.
import { beforeEach, describe, expect, it, vi } from "vitest";

// Fakes for Supabase and connection(), so the tests never touch the real
// database and run the same on every laptop and in CI.
const { query, connection } = vi.hoisted(() => ({
  query: vi.fn(),
  connection: vi.fn(),
}));
vi.mock("@supabase/supabase-js", () => ({
  createClient: () => ({
    from: () => ({ select: () => ({ limit: query }) }),
  }),
}));
vi.mock("next/server", () => ({ connection }));

import { GET } from "./route";

// Every test starts with everything set and Supabase answering, then breaks
// one thing.
beforeEach(() => {
  vi.unstubAllEnvs();
  vi.stubEnv("SUPABASE_URL", "https://test.supabase.co");
  vi.stubEnv("SUPABASE_SECRET_KEY", "test-secret");
  vi.stubEnv("AI_GATEWAY_API_KEY", "test-key");
  vi.stubEnv("VERCEL", "");
  query.mockReset();
  query.mockResolvedValue({ error: null });
  connection.mockClear();
});

async function expectDown() {
  const res = await GET();
  expect(res.status).toBe(503);
  expect(await res.json()).toEqual({ ok: false });
}

describe("GET /api/health", () => {
  it("is up when everything is set and Supabase answers", async () => {
    const res = await GET();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
  });

  // So Next.js never saves the answer at build time.
  it("waits for a real request", async () => {
    await GET();
    expect(connection).toHaveBeenCalled();
  });

  // The live site has no Supabase settings until launch, so the chat stays hidden there.
  it("is down without the Supabase URL", async () => {
    vi.stubEnv("SUPABASE_URL", "");
    await expectDown();
    expect(query).not.toHaveBeenCalled();
  });

  it("is down without the Supabase secret key", async () => {
    vi.stubEnv("SUPABASE_SECRET_KEY", "");
    await expectDown();
    expect(query).not.toHaveBeenCalled();
  });

  // Supabase usually returns problems (like a wrong key) instead of throwing.
  it("is down when Supabase returns an error", async () => {
    query.mockResolvedValue({ error: { message: "Invalid API key" } });
    await expectDown();
  });

  // The other kind of failure, like no internet, throws.
  it("is down when the Supabase call throws", async () => {
    query.mockRejectedValue(new Error("fetch failed"));
    await expectDown();
  });

  it("is down on a laptop without the AI key", async () => {
    vi.stubEnv("AI_GATEWAY_API_KEY", "");
    await expectDown();
  });

  // On Vercel, the AI Gateway logs in by itself, with no key.
  it("is up on Vercel without the AI key", async () => {
    vi.stubEnv("AI_GATEWAY_API_KEY", "");
    vi.stubEnv("VERCEL", "1");
    const res = await GET();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
  });
});
