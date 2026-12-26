// Tests for useLauncherPeek (FLU-125): the chat launcher's one-time peek on
// touch screens. The launcher's side (data-peek, the icon and label, the
// aria-label) is tested in ChatLauncher.test.tsx.
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PEEK_DELAY, PEEK_DURATION, useLauncherPeek } from "./useLauncherPeek";

// The device: can it hover (a mouse or trackpad)? Has the visitor asked for
// reduced motion? jsdom has no matchMedia, so each test stubs one.
function stubDevice({ hover = false, reducedMotion = false } = {}) {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches:
      (query === "(hover: none)" && !hover) ||
      (query === "(prefers-reduced-motion: reduce)" && reducedMotion),
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
}

function wait(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

// The hook with a pill that can come and go (rerender({ pill })).
function renderPeek(pill: boolean) {
  return renderHook(({ pill }) => useLauncherPeek(pill), {
    initialProps: { pill },
  });
}

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("useLauncherPeek", () => {
  it("waits 3s and lasts 2.5s (DECISIONS.md 2026-12-26)", () => {
    expect(PEEK_DELAY).toBe(3000);
    expect(PEEK_DURATION).toBe(2500);
  });

  describe("on a touch screen", () => {
    beforeEach(() => stubDevice());

    it("peeks once, 3s after the pill shows, for 2.5s", () => {
      const { result } = renderPeek(true);
      expect(result.current).toBe(false);

      wait(PEEK_DELAY - 1);
      expect(result.current).toBe(false);
      wait(1);
      expect(result.current).toBe(true);

      wait(PEEK_DURATION - 1);
      expect(result.current).toBe(true);
      wait(1);
      expect(result.current).toBe(false);

      // Never again.
      wait(60_000);
      expect(result.current).toBe(false);
    });

    // Checked again when the 3s are up: turning reduced motion on while it
    // waits cancels it, for good.
    it("is cancelled if reduced motion is switched on during the 3s wait", () => {
      let reducedMotion = false;
      vi.stubGlobal("matchMedia", (query: string) => ({
        matches:
          query === "(hover: none)" ||
          (query === "(prefers-reduced-motion: reduce)" && reducedMotion),
        media: query,
        addEventListener: () => {},
        removeEventListener: () => {},
      }));
      const { result, rerender } = renderPeek(true);
      wait(PEEK_DELAY - 1);

      reducedMotion = true;
      wait(1);
      expect(result.current).toBe(false);
      expect(vi.getTimerCount()).toBe(0); // no peek to end

      // Off again: still no peek this page load.
      reducedMotion = false;
      rerender({ pill: true });
      wait(60_000);
      expect(result.current).toBe(false);
    });

    it("doesn't replay when the pill goes and comes back afterwards", () => {
      const { result, rerender } = renderPeek(true);
      wait(PEEK_DELAY + PEEK_DURATION);

      rerender({ pill: false });
      rerender({ pill: true });
      wait(60_000);
      expect(result.current).toBe(false);
    });

    it("never peeks while there's no pill", () => {
      const { result } = renderPeek(false);
      wait(60_000);
      expect(result.current).toBe(false);
    });

    // Like opening the site on the Policies page, then going to the home
    // page: the launcher stays mounted, and the pill shows for the first
    // time there.
    it("counts from when the pill first shows, not from the page load", () => {
      const { result, rerender } = renderPeek(false);
      wait(10_000);

      rerender({ pill: true });
      wait(PEEK_DELAY - 1);
      expect(result.current).toBe(false);
      wait(1);
      expect(result.current).toBe(true);
    });

    // Scrolled past the Hero and video, or opened the chat, before it played.
    it("is skipped for good if the pill goes before it plays", () => {
      const { result, rerender } = renderPeek(true);
      wait(PEEK_DELAY - 1);

      rerender({ pill: false });
      rerender({ pill: true });
      wait(60_000);
      expect(result.current).toBe(false);
    });

    it("stops at once, for good, if the pill goes during it", () => {
      const { result, rerender } = renderPeek(true);
      wait(PEEK_DELAY);
      expect(result.current).toBe(true);

      rerender({ pill: false });
      expect(result.current).toBe(false);

      rerender({ pill: true });
      expect(result.current).toBe(false);
      wait(60_000);
      expect(result.current).toBe(false);
    });

    it.each([
      ["waiting", 0],
      ["peeking", PEEK_DELAY],
    ])("clears its timer when the launcher goes away (%s)", (_, before) => {
      const { unmount } = renderPeek(true);
      wait(before);
      expect(vi.getTimerCount()).toBe(1);

      unmount();
      expect(vi.getTimerCount()).toBe(0);
    });

    it("clears its timer when the pill goes", () => {
      const { rerender } = renderPeek(true);
      expect(vi.getTimerCount()).toBe(1);
      rerender({ pill: false });
      expect(vi.getTimerCount()).toBe(0);
    });
  });

  describe("never peeks", () => {
    it.each([
      ["on a screen that can hover (a mouse or trackpad)", { hover: true }],
      ["with reduced motion", { reducedMotion: true }],
      ["with a mouse and reduced motion", { hover: true, reducedMotion: true }],
    ])("%s", (_, device) => {
      stubDevice(device);
      const { result } = renderPeek(true);
      expect(vi.getTimerCount()).toBe(0); // doesn't even wait
      wait(60_000);
      expect(result.current).toBe(false);
    });

    it("without matchMedia (very old browsers)", () => {
      vi.stubGlobal("matchMedia", undefined);
      const { result } = renderPeek(true);
      wait(60_000);
      expect(result.current).toBe(false);
    });
  });
});
