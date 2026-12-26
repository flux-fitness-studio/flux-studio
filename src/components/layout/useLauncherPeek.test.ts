// Tests for useLauncherPeek (FLU-125): the chat launcher's looping peek on
// touch screens. The launcher's side (data-peek, both shapes, the icon and
// label, the aria-label) is tested in ChatLauncher.test.tsx.
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PEEK_DURATION, PEEK_REST, useLauncherPeek } from "./useLauncherPeek";

// The device: can it hover (a mouse or trackpad)? Has the visitor asked for
// reduced motion? jsdom has no matchMedia, so each test stubs one. Returns
// the settings, which a test can change midway.
function stubDevice({ hover = false, reducedMotion = false } = {}) {
  const device = { hover, reducedMotion };
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches:
      (query === "(hover: none)" && !device.hover) ||
      (query === "(prefers-reduced-motion: reduce)" && device.reducedMotion),
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
  return device;
}

function wait(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

// The hook, with the chat opening and closing (rerender({ active })).
function renderPeek(active: boolean) {
  return renderHook(({ active }) => useLauncherPeek(active), {
    initialProps: { active },
  });
}

// One full cycle from now: normal for 7s, the peek for 3s, normal again.
function expectOneCycle(result: { current: boolean }) {
  wait(PEEK_REST - 1);
  expect(result.current, "still normal just before 7s").toBe(false);
  wait(1);
  expect(result.current, "peeking at 7s").toBe(true);
  wait(PEEK_DURATION - 1);
  expect(result.current, "still peeking just before 3s").toBe(true);
  wait(1);
  expect(result.current, "normal again after 3s").toBe(false);
}

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("useLauncherPeek", () => {
  it("loops 7s normal, 3s peek (DECISIONS.md 2026-12-26)", () => {
    expect(PEEK_REST).toBe(7000);
    expect(PEEK_DURATION).toBe(3000);
  });

  describe("on a touch screen", () => {
    beforeEach(() => stubDevice());

    it("loops: 7s normal, 3s peek, 7s normal, 3s peek…", () => {
      const { result } = renderPeek(true);
      expect(result.current).toBe(false);
      for (let cycle = 0; cycle < 5; cycle++) expectOneCycle(result);
    });

    it("keeps one timer at a time", () => {
      renderPeek(true);
      expect(vi.getTimerCount()).toBe(1);
      wait(PEEK_REST);
      expect(vi.getTimerCount()).toBe(1);
      wait(PEEK_DURATION);
      expect(vi.getTimerCount()).toBe(1);
    });

    it("never peeks while inactive (the chat is open)", () => {
      const { result } = renderPeek(false);
      expect(vi.getTimerCount()).toBe(0);
      wait(60_000);
      expect(result.current).toBe(false);
    });

    it.each([
      ["while it waits", PEEK_REST - 1],
      ["during a peek", PEEK_REST],
    ])(
      "stops at once when the chat opens (%s), and starts a fresh loop when it closes",
      (_, before) => {
        const { result, rerender } = renderPeek(true);
        wait(before);

        rerender({ active: false });
        expect(result.current).toBe(false);
        expect(vi.getTimerCount()).toBe(0);
        wait(60_000);
        expect(result.current).toBe(false);

        rerender({ active: true });
        expect(result.current).toBe(false); // no leftover peek
        expectOneCycle(result); // a full 7s first
        expectOneCycle(result);
      },
    );

    // Checked again at the end of each 7s wait: turning reduced motion on
    // stops the loop.
    it.each([
      ["the first", 0],
      ["a later", PEEK_REST + PEEK_DURATION],
    ])(
      "stops if reduced motion is switched on during %s 7s wait",
      (_, before) => {
        const device = stubDevice();
        const { result } = renderPeek(true);
        wait(before + PEEK_REST - 1);

        device.reducedMotion = true;
        wait(1);
        expect(result.current).toBe(false);
        expect(vi.getTimerCount()).toBe(0); // the loop is over
        wait(60_000);
        expect(result.current).toBe(false);
      },
    );

    it("stops if a mouse is connected during a 7s wait", () => {
      const device = stubDevice();
      const { result } = renderPeek(true);
      wait(PEEK_REST - 1);

      device.hover = true;
      wait(1);
      expect(result.current).toBe(false);
      expect(vi.getTimerCount()).toBe(0);
    });

    // A fresh start when the chat closes checks the device again.
    it("starts again after the chat opens and closes, once reduced motion is off", () => {
      const device = stubDevice({ reducedMotion: true });
      const { result, rerender } = renderPeek(true);
      wait(60_000);
      expect(result.current).toBe(false);

      device.reducedMotion = false;
      rerender({ active: false });
      rerender({ active: true });
      expectOneCycle(result);
    });

    it.each([
      ["while it waits", 0],
      ["during a peek", PEEK_REST],
    ])("clears its timer when the launcher goes away (%s)", (_, before) => {
      const { unmount } = renderPeek(true);
      wait(before);
      expect(vi.getTimerCount()).toBe(1);

      unmount();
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
