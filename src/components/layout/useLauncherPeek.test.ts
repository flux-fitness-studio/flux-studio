// Tests for useLauncherPeek (FLU-125): the chat launcher's looping peek on
// touch screens. The launcher's side (data-peek, both shapes, the icon and
// label, the aria-label) is tested in ChatLauncher.test.tsx.
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  INITIAL_DELAY,
  PEEK_DURATION,
  PEEK_REST,
  useLauncherPeek,
} from "./useLauncherPeek";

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

// One cycle from now: normal for `normal` ms, the peek for 3s, normal again.
function expectCycle(result: { current: boolean }, normal: number) {
  wait(normal - 1);
  expect(result.current, `still normal just before ${normal}ms`).toBe(false);
  wait(1);
  expect(result.current, `peeking at ${normal}ms`).toBe(true);
  wait(PEEK_DURATION - 1);
  expect(result.current, "still peeking just before 3s").toBe(true);
  wait(1);
  expect(result.current, "normal again after 3s").toBe(false);
}
// The first one: 3s normal. Every one after it: 7s normal.
const expectFirstCycle = (result: { current: boolean }) =>
  expectCycle(result, INITIAL_DELAY);
const expectNextCycle = (result: { current: boolean }) =>
  expectCycle(result, PEEK_REST);

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("useLauncherPeek", () => {
  it("waits 3s at first, then loops 7s normal, 3s peek (DECISIONS.md 2026-12-26)", () => {
    expect(INITIAL_DELAY).toBe(3000);
    expect(PEEK_REST).toBe(7000);
    expect(PEEK_DURATION).toBe(3000);
  });

  describe("on a touch screen", () => {
    beforeEach(() => stubDevice());

    it("loops: 3s normal, 3s peek, then 7s normal, 3s peek…", () => {
      const { result } = renderPeek(true);
      expect(result.current).toBe(false);
      expectFirstCycle(result);
      for (let cycle = 0; cycle < 4; cycle++) expectNextCycle(result);
    });

    // In the launcher, active starts false until the health check answers.
    it("waits 3s from when it first becomes active, not from the page load", () => {
      const { result, rerender } = renderPeek(false);
      wait(30_000);
      rerender({ active: true });
      expectFirstCycle(result);
      expectNextCycle(result);
    });

    it("keeps one timer at a time", () => {
      renderPeek(true);
      expect(vi.getTimerCount()).toBe(1);
      wait(INITIAL_DELAY);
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
      ["during the first wait", INITIAL_DELAY - 1],
      ["during the first peek", INITIAL_DELAY],
      ["during a later wait", INITIAL_DELAY + PEEK_DURATION + 1000],
      ["during a later peek", INITIAL_DELAY + PEEK_DURATION + PEEK_REST],
    ])(
      "stops at once when the chat opens (%s), and starts again with 7s normal when it closes",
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
        // Not after 3s: it doesn't peek straight away at someone who has
        // just closed the chat.
        wait(INITIAL_DELAY);
        expect(result.current).toBe(false);
        expectCycle(result, PEEK_REST - INITIAL_DELAY); // the rest of the 7s
        expectNextCycle(result);
      },
    );

    it("starts with 7s every time the chat closes, not just the first", () => {
      const { result, rerender } = renderPeek(true);
      for (let visit = 0; visit < 3; visit++) {
        rerender({ active: false });
        rerender({ active: true });
        expectNextCycle(result);
      }
    });

    // Checked again at the end of each wait: turning reduced motion on stops
    // the loop.
    it.each([
      ["the first (3s)", 0, INITIAL_DELAY],
      ["a later (7s)", INITIAL_DELAY + PEEK_DURATION, PEEK_REST],
    ])(
      "stops if reduced motion is switched on during %s wait",
      (_, before, waitLength) => {
        const device = stubDevice();
        const { result } = renderPeek(true);
        wait(before + waitLength - 1);

        device.reducedMotion = true;
        wait(1);
        expect(result.current).toBe(false);
        expect(vi.getTimerCount()).toBe(0); // the loop is over
        wait(60_000);
        expect(result.current).toBe(false);
      },
    );

    it("stops if a mouse is connected during a wait", () => {
      const device = stubDevice();
      const { result } = renderPeek(true);
      wait(INITIAL_DELAY - 1);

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
      expectNextCycle(result);
    });

    it.each([
      ["while it waits", 0],
      ["during a peek", INITIAL_DELAY],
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
