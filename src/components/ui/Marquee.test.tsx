// Unit tests for Marquee covering screen-reader and focus deduplication
// (aria-hidden and inert on duplicate copies), scroll speed sizing (default 100px/s,
// custom speed prop), short-row repetition on wide containers, faded edges, paused
// state, and prefers-reduced-motion fallback behavior.
import { afterEach, beforeEach, describe, it, expect, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { Marquee } from "./Marquee";

type ChangeListener = (event: MediaQueryListEvent) => void;

function stubReducedMotion(initialMatches: boolean) {
  const listeners = new Set<ChangeListener>();
  const mediaQueryList = {
    matches: initialMatches,
    media: "(prefers-reduced-motion: reduce)",
    onchange: null,
    addEventListener: vi.fn((event: string, listener: ChangeListener) => {
      if (event === "change") listeners.add(listener);
    }),
    removeEventListener: vi.fn((event: string, listener: ChangeListener) => {
      if (event === "change") listeners.delete(listener);
    }),
    addListener: vi.fn((listener: ChangeListener) => {
      listeners.add(listener);
    }),
    removeListener: vi.fn((listener: ChangeListener) => {
      listeners.delete(listener);
    }),
    dispatchEvent: vi.fn(),
  };

  vi.stubGlobal(
    "matchMedia",
    vi.fn().mockImplementation((query: string) =>
      query === "(prefers-reduced-motion: reduce)"
        ? mediaQueryList
        : {
            matches: false,
            media: query,
            onchange: null,
            addEventListener: vi.fn(),
            removeEventListener: vi.fn(),
            addListener: vi.fn(),
            removeListener: vi.fn(),
            dispatchEvent: vi.fn(),
          },
    ),
  );

  return (nextMatches: boolean) => {
    mediaQueryList.matches = nextMatches;
    const event = {
      matches: nextMatches,
      media: "(prefers-reduced-motion: reduce)",
    } as MediaQueryListEvent;
    act(() => {
      listeners.forEach((listener) => listener(event));
    });
  };
}

describe("Marquee", () => {
  beforeEach(() => {
    stubReducedMotion(false);
    vi.stubGlobal(
      "ResizeObserver",
      class {
        private callback: ResizeObserverCallback;
        constructor(callback: ResizeObserverCallback) {
          this.callback = callback;
        }
        observe(target: Element) {
          this.callback(
            [
              {
                target,
                contentRect: { width: 700 } as DOMRectReadOnly,
              } as ResizeObserverEntry,
            ],
            this as unknown as ResizeObserver,
          );
        }
        unobserve() {}
        disconnect() {}
      },
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("renders its children once to screen readers and hides the duplicated loop copy with aria-hidden", () => {
    const { container } = render(
      <Marquee>
        <h3>Pilates</h3>
        <h3>Sculpt</h3>
      </Marquee>,
    );

    // Screen readers only see one copy of each item.
    expect(screen.getAllByRole("heading", { name: "Pilates" })).toHaveLength(1);
    expect(screen.getAllByRole("heading", { name: "Sculpt" })).toHaveLength(1);

    // A duplicated copy exists in the DOM for the seamless loop, hidden from assistive tech and focus.
    const hiddenCopy = container.querySelector('[aria-hidden="true"]');
    expect(hiddenCopy).not.toBeNull();
    expect(hiddenCopy?.hasAttribute("inert")).toBe(true);
    expect(hiddenCopy?.textContent).toContain("Pilates");
    expect(hiddenCopy?.textContent).toContain("Sculpt");
  });

  it("sets --marquee-duration from measured width at 100px/s and fades left/right edges", () => {
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({
      width: 700,
    } as DOMRect);

    const { container } = render(
      <Marquee>
        <h3>Pilates</h3>
        <h3>Sculpt</h3>
      </Marquee>,
    );

    const hiddenCopy = container.querySelector('[aria-hidden="true"]');
    const track = hiddenCopy?.parentElement as HTMLElement | null;
    expect(track?.style.getPropertyValue("--marquee-duration")).toBe("7s");

    const wrapper = container.firstElementChild as HTMLElement | null;
    expect(wrapper?.className).toMatch(/mask-/);
  });

  it("calculates duration using custom speed prop (e.g., 115px/s faster than default 100px/s)", () => {
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({
      width: 700,
    } as DOMRect);

    const { container } = render(
      <Marquee speed={115}>
        <h3>Pilates</h3>
        <h3>Sculpt</h3>
      </Marquee>,
    );

    const hiddenCopy = container.querySelector('[aria-hidden="true"]');
    const track = hiddenCopy?.parentElement as HTMLElement | null;
    // 700px / 115px/s ≈ 6.09s, rounded
    expect(track?.style.getPropertyValue("--marquee-duration")).toMatch(
      /6\.\d+s/,
    );
  });

  // 0 would give "Infinitys", a negative number a negative time, and NaN or
  // Infinity no time at all: the row would stop. Use the default 100px/s instead.
  it.each([0, -50, Number.NaN, Number.POSITIVE_INFINITY])(
    "falls back to 100px/s when speed is %s",
    (speed) => {
      vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({
        width: 700,
      } as DOMRect);

      const { container } = render(
        <Marquee speed={speed}>
          <h3>Pilates</h3>
          <h3>Sculpt</h3>
        </Marquee>,
      );

      const hiddenCopy = container.querySelector('[aria-hidden="true"]');
      const track = hiddenCopy?.parentElement as HTMLElement | null;
      // 700px / 100px/s = 7s, the same as with no speed at all
      expect(track?.style.getPropertyValue("--marquee-duration")).toBe("7s");
    },
  );

  it("pauses the marquee when paused={true} and runs by default", () => {
    const { container, rerender } = render(
      <Marquee>
        <h3>Pilates</h3>
        <h3>Sculpt</h3>
      </Marquee>,
    );

    const getTrack = () =>
      container.querySelector('[aria-hidden="true"]')
        ?.parentElement as HTMLElement | null;

    const isTrackPaused = (track: HTMLElement | null) =>
      Boolean(
        track?.className.includes("[animation-play-state:paused]") ||
        track?.style.animationPlayState === "paused",
      );

    expect(isTrackPaused(getTrack())).toBe(false);

    rerender(
      <Marquee paused={true}>
        <h3>Pilates</h3>
        <h3>Sculpt</h3>
      </Marquee>,
    );
    expect(isTrackPaused(getTrack())).toBe(true);

    rerender(
      <Marquee paused={false}>
        <h3>Pilates</h3>
        <h3>Sculpt</h3>
      </Marquee>,
    );
    expect(isTrackPaused(getTrack())).toBe(false);
  });

  it("toggles between animated loop and accessible scrollable row when prefers-reduced-motion changes", () => {
    const setReducedMotion = stubReducedMotion(false);

    const { container, rerender } = render(
      <Marquee>
        <h3>Pilates</h3>
        <h3>Sculpt</h3>
      </Marquee>,
    );

    const hasMarqueeAnimation = () =>
      Array.from(container.querySelectorAll("*")).some((el) =>
        (el.getAttribute("class") ?? "").includes(
          "motion-safe:animate-[marquee",
        ),
      );

    const getWrapper = () => container.firstElementChild as HTMLElement | null;
    expect(container.querySelector('[aria-hidden="true"]')).not.toBeNull();
    expect(getWrapper()?.getAttribute("tabindex")).toBeNull();
    expect(screen.queryByRole("region")).toBeNull();
    expect(hasMarqueeAnimation()).toBe(true);

    // Live 'change' event switches the mounted Marquee to reduced-motion mode.
    setReducedMotion(true);

    const reducedWrapper = getWrapper();
    expect(container.querySelector('[aria-hidden="true"]')).toBeNull();
    expect(reducedWrapper?.className).toContain("overflow-x-auto");
    expect(reducedWrapper?.getAttribute("tabindex")).toBe("0");
    const defaultRegion = screen.getByRole("region", {
      name: "Scrolling content",
    });
    expect(defaultRegion.getAttribute("tabindex")).toBe("0");
    expect(hasMarqueeAnimation()).toBe(false);

    rerender(
      <Marquee ariaLabel="Studio classes">
        <h3>Pilates</h3>
        <h3>Sculpt</h3>
      </Marquee>,
    );
    const labeledRegion = screen.getByRole("region", {
      name: "Studio classes",
    });
    expect(labeledRegion.getAttribute("tabindex")).toBe("0");
    expect(getWrapper()?.className).toContain("overflow-x-auto");

    // Toggling reduced-motion back off restores the animated loop.
    setReducedMotion(false);

    const restoredWrapper = getWrapper();
    expect(container.querySelector('[aria-hidden="true"]')).not.toBeNull();
    expect(restoredWrapper?.className).toContain("overflow-hidden");
    expect(restoredWrapper?.className).toMatch(/mask-/);
    expect(restoredWrapper?.getAttribute("tabindex")).toBeNull();
    expect(screen.queryByRole("region")).toBeNull();
    expect(hasMarqueeAnimation()).toBe(true);
  });

  it("repeats inert aria-hidden copies to cover wide containers while keeping 100px/s speed", () => {
    vi.stubGlobal(
      "ResizeObserver",
      class {
        private callback: ResizeObserverCallback;
        constructor(callback: ResizeObserverCallback) {
          this.callback = callback;
        }
        observe(target: Element) {
          const isOuterWrapper = target.className.includes("overflow-hidden");
          const width = isOuterWrapper ? 1000 : 350;
          this.callback(
            [
              {
                target,
                contentRect: { width } as DOMRectReadOnly,
              } as ResizeObserverEntry,
            ],
            this as unknown as ResizeObserver,
          );
        }
        unobserve() {}
        disconnect() {}
      },
    );

    const { container } = render(
      <Marquee>
        <h3>Pilates</h3>
        <h3>Sculpt</h3>
      </Marquee>,
    );

    // Screen readers still see only one copy of each item.
    expect(screen.getAllByRole("heading", { name: "Pilates" })).toHaveLength(1);
    expect(screen.getAllByRole("heading", { name: "Sculpt" })).toHaveLength(1);

    // 1000px container / 350px content = 3 copies per half (6 total: 1 primary + 5 hidden inert).
    const hiddenCopies = container.querySelectorAll('[aria-hidden="true"]');
    expect(hiddenCopies).toHaveLength(5);
    hiddenCopies.forEach((copy) => {
      expect(copy.hasAttribute("inert")).toBe(true);
    });

    // Half-track width is 3 * 350 = 1050px, so at 100px/s duration is 10.5s.
    const track = hiddenCopies[0]?.parentElement as HTMLElement | null;
    expect(track?.style.getPropertyValue("--marquee-duration")).toBe("10.5s");
  });
  // FLU-71: a tiny pause button in the row's top-right corner. Its label always
  // says what the next tap does (no aria-pressed).
  const labels = { pause: "Pause slider", play: "Play slider" };

  it("has a small Pause slider button that stops the row, then Play slider starts it again", () => {
    const { container } = render(
      <Marquee labels={labels}>
        <h3>Pilates</h3>
      </Marquee>,
    );
    const track = () =>
      container.querySelector('[aria-hidden="true"]')
        ?.parentElement as HTMLElement;
    expect(track().className).not.toContain("[animation-play-state:paused]");

    fireEvent.click(screen.getByRole("button", { name: "Pause slider" }));
    expect(track().className).toContain("[animation-play-state:paused]");

    fireEvent.click(screen.getByRole("button", { name: "Play slider" }));
    expect(track().className).not.toContain("[animation-play-state:paused]");
  });

  it("has no pause button with reduced motion, because the row doesn't move", () => {
    stubReducedMotion(true);
    render(
      <Marquee labels={labels}>
        <h3>Pilates</h3>
      </Marquee>,
    );
    expect(screen.queryByRole("button")).toBeNull();
  });
});
