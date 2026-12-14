// Unit tests for checkChatHealth (FLU-89, Track C: C2): when the chat's answer
// engine counts as up, the 5-second timeout, and stopping the check early.
// How the launcher uses it (hidden until healthy) is tested in
// src/components/layout/ChatLauncher.test.tsx.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  CHAT_HEALTH_TIMEOUT_MS,
  CHAT_HEALTH_URL,
  checkChatHealth,
} from "./chatHealth";

// A fake reply from the health check: a status and what its JSON reads as.
function reply(status: number, body: unknown) {
  return { ok: status >= 200 && status < 300, status, json: async () => body };
}

// Like a real fetch that never answers: it only stops (with an AbortError)
// when its signal is aborted, or straight away if it already was.
function neverAnswers(_url: string, options: RequestInit) {
  return new Promise((_resolve, reject) => {
    const aborted = () =>
      reject(new DOMException("The operation was aborted.", "AbortError"));
    if (options.signal?.aborted) aborted();
    options.signal?.addEventListener("abort", aborted);
  });
}

// The signal checkChatHealth passed to fetch.
function signalSentToFetch(fetchMock: ReturnType<typeof vi.fn>): AbortSignal {
  return fetchMock.mock.calls[0][1].signal;
}

describe("checkChatHealth", () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  // Pins the values Track B still has to confirm (FLU-82, FLU-87), so
  // changing them is a deliberate change to this test too.
  it("asks GET /api/health, and gives up after 5 seconds", () => {
    expect(CHAT_HEALTH_URL).toBe("/api/health");
    expect(CHAT_HEALTH_TIMEOUT_MS).toBe(5000);
  });

  it("asks the server every time, with a signal, never a saved answer", async () => {
    fetchMock.mockResolvedValue(reply(200, { ok: true }));
    await checkChatHealth();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/health");
    expect(options.cache).toBe("no-store");
    expect(options.signal).toBeInstanceOf(AbortSignal);
  });

  describe("what counts as up", () => {
    it("is up for a 200 with { ok: true }", async () => {
      fetchMock.mockResolvedValue(reply(200, { ok: true }));
      expect(await checkChatHealth()).toBe(true);
    });

    // Only the real true counts. Anything that only looks like it doesn't.
    it.each([
      ['{ ok: "true" }', { ok: "true" }],
      ["{ ok: 1 }", { ok: 1 }],
      ["{ ok: false }", { ok: false }],
      ["{} (no ok)", {}],
      ["null", null],
      ["true (not an object)", true],
      ['"ok" (text)', "ok"],
      ["[] (a list)", []],
    ])("is down for a 200 with %s", async (_, body) => {
      fetchMock.mockResolvedValue(reply(200, body));
      expect(await checkChatHealth()).toBe(false);
    });

    it.each([201, 204, 404, 500, 503])(
      "is down for status %i, even with { ok: true }",
      async (status) => {
        fetchMock.mockResolvedValue(reply(status, { ok: true }));
        expect(await checkChatHealth()).toBe(false);
      },
    );

    it("is down when the reply isn't JSON", async () => {
      fetchMock.mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => {
          throw new SyntaxError("Unexpected token '<'");
        },
      });
      expect(await checkChatHealth()).toBe(false);
    });

    it("is down on a network error, without throwing", async () => {
      fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));
      await expect(checkChatHealth()).resolves.toBe(false);
    });
  });

  describe("timeout", () => {
    it("waits up to exactly 5000ms, then stops the request and says down", async () => {
      vi.useFakeTimers();
      fetchMock.mockImplementation(neverAnswers);
      let result: boolean | undefined;
      checkChatHealth().then((up) => (result = up));

      await vi.advanceTimersByTimeAsync(CHAT_HEALTH_TIMEOUT_MS - 1);
      expect(signalSentToFetch(fetchMock).aborted).toBe(false);
      expect(result).toBeUndefined(); // still waiting at 4999ms

      await vi.advanceTimersByTimeAsync(1);
      expect(signalSentToFetch(fetchMock).aborted).toBe(true);
      expect(result).toBe(false);
    });

    it("clears its timer once the server answers, so nothing fires later", async () => {
      vi.useFakeTimers();
      fetchMock.mockResolvedValue(reply(200, { ok: true }));
      expect(await checkChatHealth()).toBe(true);
      expect(vi.getTimerCount()).toBe(0);
    });
  });

  describe("stopping it early (the caller's signal)", () => {
    it("stops the request and says down when the caller aborts", async () => {
      fetchMock.mockImplementation(neverAnswers);
      const caller = new AbortController();
      const check = checkChatHealth(caller.signal);

      caller.abort();

      await expect(check).resolves.toBe(false);
      expect(signalSentToFetch(fetchMock).aborted).toBe(true);
    });

    it("doesn't wait at all if the caller's signal is already aborted", async () => {
      fetchMock.mockImplementation(neverAnswers);
      const caller = new AbortController();
      caller.abort();

      await expect(checkChatHealth(caller.signal)).resolves.toBe(false);
      expect(signalSentToFetch(fetchMock).aborted).toBe(true);
    });

    it("stops listening to the caller's signal once it's done", async () => {
      fetchMock.mockResolvedValue(reply(200, { ok: true }));
      const caller = new AbortController();
      const added = vi.spyOn(caller.signal, "addEventListener");
      const removed = vi.spyOn(caller.signal, "removeEventListener");

      await checkChatHealth(caller.signal);

      expect(added).toHaveBeenCalledTimes(1);
      expect(removed).toHaveBeenCalledWith("abort", added.mock.calls[0][1]);
    });

    it("doesn't stop the request when the caller aborts after it's done", async () => {
      fetchMock.mockResolvedValue(reply(200, { ok: true }));
      const caller = new AbortController();
      await checkChatHealth(caller.signal);

      caller.abort();

      expect(signalSentToFetch(fetchMock).aborted).toBe(false);
    });
  });
});
