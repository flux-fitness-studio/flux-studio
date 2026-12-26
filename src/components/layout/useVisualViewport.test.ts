// Tests for useVisualViewport (FLU-123): the visible part of the screen on
// phones, and whether the keyboard is open. jsdom has no visualViewport, so
// each test stubs one.
import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useVisualViewport } from "./useVisualViewport";

// A fake window.visualViewport (height, offsetTop) and the page's own height
// (documentElement.clientHeight). move() is what a phone does when the
// keyboard opens or closes.
function stubVisualViewport(height: number, offsetTop = 0, pageHeight = 800) {
  const viewport = Object.assign(new EventTarget(), { height, offsetTop });
  vi.stubGlobal("visualViewport", viewport);
  Object.defineProperty(document.documentElement, "clientHeight", {
    configurable: true,
    get: () => pageHeight,
  });
  return {
    viewport,
    move(next: { height: number; offsetTop: number }, event = "resize") {
      Object.assign(viewport, next);
      act(() => {
        viewport.dispatchEvent(new Event(event));
      });
    },
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  delete (document.documentElement as { clientHeight?: number }).clientHeight;
});

describe("useVisualViewport", () => {
  it("gives the visible area's top and height", () => {
    stubVisualViewport(700, 40);
    const { result } = renderHook(() => useVisualViewport(true));
    expect(result.current).toEqual({
      top: 40,
      height: 700,
      keyboardOpen: false,
    });
  });

  describe("the keyboard: more than 150px shorter than the page", () => {
    it.each([
      [800, false], // nothing in the way
      [650, false], // exactly 150px shorter: a toolbar, not a keyboard
      [649, true], // 151px shorter: the keyboard
      [400, true],
    ])("visible height %ipx of 800px: keyboardOpen %s", (height, open) => {
      stubVisualViewport(height);
      const { result } = renderHook(() => useVisualViewport(true));
      expect(result.current?.keyboardOpen).toBe(open);
    });
  });

  it("follows the visible area as the keyboard opens and closes", () => {
    const phone = stubVisualViewport(800);
    const { result } = renderHook(() => useVisualViewport(true));

    phone.move({ height: 400, offsetTop: 300 });
    expect(result.current).toEqual({
      top: 300,
      height: 400,
      keyboardOpen: true,
    });

    // iOS slides the visible area without resizing it: a scroll event.
    phone.move({ height: 400, offsetTop: 250 }, "scroll");
    expect(result.current?.top).toBe(250);

    phone.move({ height: 800, offsetTop: 0 });
    expect(result.current?.keyboardOpen).toBe(false);
  });

  // Turning the phone sideways changes the page's own height.
  it("follows the page's height when the window resizes", () => {
    stubVisualViewport(400, 0, 800);
    const { result } = renderHook(() => useVisualViewport(true));
    expect(result.current?.keyboardOpen).toBe(true);

    Object.defineProperty(document.documentElement, "clientHeight", {
      configurable: true,
      get: () => 400,
    });
    act(() => {
      window.dispatchEvent(new Event("resize"));
    });
    expect(result.current?.keyboardOpen).toBe(false);
  });

  it("gives null when inactive (desktop), and listens to nothing", () => {
    const { viewport } = stubVisualViewport(400);
    const listen = vi.spyOn(viewport, "addEventListener");
    const { result } = renderHook(() => useVisualViewport(false));
    expect(result.current).toBeNull();
    expect(listen).not.toHaveBeenCalled();
  });

  it("gives null without window.visualViewport (very old browsers)", () => {
    vi.stubGlobal("visualViewport", undefined);
    const { result } = renderHook(() => useVisualViewport(true));
    expect(result.current).toBeNull();
  });

  describe("stops listening", () => {
    // Every listener it added (event name and function) is removed again.
    function watchListeners() {
      const { viewport } = stubVisualViewport(800);
      const spies = {
        viewportAdd: vi.spyOn(viewport, "addEventListener"),
        viewportRemove: vi.spyOn(viewport, "removeEventListener"),
        windowAdd: vi.spyOn(window, "addEventListener"),
        windowRemove: vi.spyOn(window, "removeEventListener"),
      };
      return {
        ...spies,
        expectAllRemoved() {
          const added = spies.viewportAdd.mock.calls.map(([type, fn]) => [
            type,
            fn,
          ]);
          expect(added.map(([type]) => type).sort()).toEqual([
            "resize",
            "scroll",
          ]);
          for (const [type, fn] of added) {
            expect(spies.viewportRemove).toHaveBeenCalledWith(type, fn);
          }
          const windowResize = spies.windowAdd.mock.calls.find(
            ([type]) => type === "resize",
          );
          expect(windowResize).toBeDefined();
          expect(spies.windowRemove).toHaveBeenCalledWith(
            "resize",
            windowResize![1],
          );
        },
      };
    }

    it("removes all three listeners when the chat closes (unmount)", () => {
      const listeners = watchListeners();
      const { unmount } = renderHook(() => useVisualViewport(true));
      unmount();
      listeners.expectAllRemoved();
    });

    // A phone turned sideways into desktop width while the chat is open.
    it("removes all three listeners when it becomes inactive, and gives null", () => {
      const listeners = watchListeners();
      const { result, rerender } = renderHook(
        ({ active }) => useVisualViewport(active),
        { initialProps: { active: true } },
      );
      rerender({ active: false });
      listeners.expectAllRemoved();
      expect(result.current).toBeNull();
    });
  });
});
