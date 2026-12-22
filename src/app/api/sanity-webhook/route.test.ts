// @vitest-environment node
// Tests for POST /api/sanity-webhook (FLU-88): only a call signed with
// SANITY_WEBHOOK_SECRET reloads the chat's content; everything else is refused
// and nothing is loaded. Signatures are made with Sanity's own @sanity/webhook,
// exactly like Sanity signs its calls.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { encodeSignatureHeader, SIGNATURE_HEADER_NAME } from "@sanity/webhook";

// A fake loader, so tests never call Sanity, the AI or the database.
const { loadContent } = vi.hoisted(() => ({ loadContent: vi.fn() }));
vi.mock("@/lib/loadContent", () => ({ loadContent }));
const { createClient } = vi.hoisted(() => ({
  createClient: vi.fn(() => ({ fake: "supabase" })),
}));
vi.mock("@supabase/supabase-js", () => ({ createClient }));

import { POST } from "./route";

const SECRET = "TEST WEBHOOK SECRET";
// Roughly what Sanity sends when an FAQ is published.
const BODY = JSON.stringify({ _id: "faq-1", _type: "faq" });

// A call to the route, signed with the given secret (or not signed at all).
async function call(options: { secret?: string; body?: string } = {}) {
  const body = options.body ?? BODY;
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (options.secret) {
    headers[SIGNATURE_HEADER_NAME] = await encodeSignatureHeader(
      body,
      Date.now(),
      options.secret,
    );
  }
  return POST(
    new Request("http://localhost/api/sanity-webhook", {
      method: "POST",
      headers,
      body,
    }),
  );
}

beforeEach(() => {
  loadContent.mockReset().mockResolvedValue({ rows: 56, tries: 1 });
  createClient.mockClear();
  vi.stubEnv("SANITY_WEBHOOK_SECRET", SECRET);
  vi.stubEnv("SUPABASE_URL", "https://example.supabase.co");
  vi.stubEnv("SUPABASE_SECRET_KEY", "test-key");
  // The route logs failures; keep test output clean.
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("POST /api/sanity-webhook", () => {
  describe("refuses calls that aren't from Sanity, and loads nothing", () => {
    it("with no signature", async () => {
      const response = await call();
      expect(response.status).toBe(401);
      expect(await response.json()).toEqual({ ok: false });
      expect(loadContent).not.toHaveBeenCalled();
    });

    it("signed with the wrong secret", async () => {
      const response = await call({ secret: "WRONG SECRET" });
      expect(response.status).toBe(401);
      expect(loadContent).not.toHaveBeenCalled();
    });

    it("when the body was changed after signing", async () => {
      const signature = await encodeSignatureHeader(BODY, Date.now(), SECRET);
      const response = await POST(
        new Request("http://localhost/api/sanity-webhook", {
          method: "POST",
          headers: { [SIGNATURE_HEADER_NAME]: signature },
          body: JSON.stringify({ _id: "something-else" }),
        }),
      );
      expect(response.status).toBe(401);
      expect(loadContent).not.toHaveBeenCalled();
    });

    it("with a signature that isn't in Sanity's format", async () => {
      const response = await POST(
        new Request("http://localhost/api/sanity-webhook", {
          method: "POST",
          headers: { [SIGNATURE_HEADER_NAME]: "not-a-signature" },
          body: BODY,
        }),
      );
      expect(response.status).toBe(401);
      expect(loadContent).not.toHaveBeenCalled();
    });
  });

  describe("a correctly signed call", () => {
    it("reloads all the content and says how many rows were saved, and in how many tries", async () => {
      loadContent.mockResolvedValue({ rows: 56, tries: 2 });
      const response = await call({ secret: SECRET });
      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({ ok: true, rows: 56, tries: 2 });
      expect(loadContent).toHaveBeenCalledTimes(1);
    });

    it("loads into the Supabase project from SUPABASE_URL", async () => {
      await call({ secret: SECRET });
      expect(createClient).toHaveBeenCalledWith(
        "https://example.supabase.co",
        "test-key",
        expect.anything(),
      );
      expect(loadContent).toHaveBeenCalledWith({ fake: "supabase" });
    });

    it("reloads everything whatever the body says (a delete too)", async () => {
      const response = await call({
        secret: SECRET,
        body: JSON.stringify({ _id: "coach-1", _type: "coach" }),
      });
      expect(response.status).toBe(200);
      expect(loadContent).toHaveBeenCalledTimes(1);
    });

    it("gives 500 when the loader fails, so Sanity tries again, and never says why", async () => {
      loadContent.mockRejectedValue(new Error("TEST SECRET DETAIL"));
      const response = await call({ secret: SECRET });
      expect(response.status).toBe(500);
      const text = await response.text();
      expect(text).toBe(JSON.stringify({ ok: false }));
      expect(text).not.toContain("TEST SECRET DETAIL");
    });
  });

  describe("when this deployment isn't set up", () => {
    it.each(["SANITY_WEBHOOK_SECRET", "SUPABASE_URL", "SUPABASE_SECRET_KEY"])(
      "refuses with 500 and loads nothing when %s is missing",
      async (name) => {
        vi.stubEnv(name, "");
        const response = await call({ secret: SECRET });
        expect(response.status).toBe(500);
        expect(loadContent).not.toHaveBeenCalled();
      },
    );
  });
});
