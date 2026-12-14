// chatHealth: is the chat's answer engine up? (FLU-89, Track C: C2)
// The chat launcher asks this once when the page loads, and only shows when
// the answer is yes, so visitors never see a chat button that doesn't work.
//
// NOT FINAL: Track B (FLU-82, FLU-87) still has to decide the health check's
// URL and reply. Until then: GET /api/health → 200 with { ok: true } means up.
// When Track B decides, change the two constants and readHealthy() below; the
// launcher doesn't need to change (it can also be given another check).
//
// Down, slow or broken all count as "not up": anything other than a 200 with
// { ok: true }, a reply that isn't JSON, a network error, or no answer within
// CHAT_HEALTH_TIMEOUT_MS. It never throws.
// Tests: src/components/layout/ChatLauncher.test.tsx ("health check")

// Where the answer engine says if it's up.
export const CHAT_HEALTH_URL = "/api/health";

// How long to wait before giving up (and keeping the chat hidden).
export const CHAT_HEALTH_TIMEOUT_MS = 5000;

// True only for a reply of { ok: true }.
function readHealthy(reply: unknown): boolean {
  return (
    typeof reply === "object" &&
    reply !== null &&
    "ok" in reply &&
    reply.ok === true
  );
}

// signal: lets the caller stop the check early (e.g. the launcher leaves the
// page before it answers).
export async function checkChatHealth(signal?: AbortSignal): Promise<boolean> {
  // One controller stops the request on either the timeout or the caller's signal.
  const controller = new AbortController();
  const stop = () => controller.abort();
  const timer = setTimeout(stop, CHAT_HEALTH_TIMEOUT_MS);
  if (signal?.aborted) stop();
  signal?.addEventListener("abort", stop);

  try {
    const response = await fetch(CHAT_HEALTH_URL, {
      signal: controller.signal,
      // Always ask the server: a saved "up" from earlier could be out of date.
      cache: "no-store",
    });
    if (response.status !== 200) return false;
    return readHealthy(await response.json());
  } catch {
    // Network error, timeout, stopped by the caller, or not JSON: not up.
    return false;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", stop);
  }
}
