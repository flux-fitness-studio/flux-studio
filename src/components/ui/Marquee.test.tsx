// Unit tests for the Marquee component.
import { afterEach, beforeEach, describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { Marquee } from "./Marquee";

function stubReducedMotion(matches: boolean) {
  vi.stubGlobal(
    "matchMedia",
    vi.fn().mockImplementation((query: string) => ({
      matches: query === "(prefers-reduced-motion: reduce)" ? matches : false,
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  );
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

    // A duplicated copy exists in the DOM for the seamless loop, hidden from assistive tech.
    const hiddenCopy = container.querySelector('[aria-hidden="true"]');
    expect(hiddenCopy).not.toBeNull();
    expect(hiddenCopy?.textContent).toContain("Pilates");
    expect(hiddenCopy?.textContent).toContain("Sculpt");
  });

  it("sets --marquee-duration from measured width at 70px/s and fades left/right edges", () => {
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
    expect(track?.style.getPropertyValue("--marquee-duration")).toBe("10s");

    const wrapper = container.firstElementChild as HTMLElement | null;
    expect(wrapper?.className).toMatch(/mask-/);
  });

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

  it("disables animation and falls back to a keyboard-scrollable row when prefers-reduced-motion is reduce", () => {
    stubReducedMotion(true);

    const { container } = render(
      <Marquee>
        <h3>Pilates</h3>
        <h3>Sculpt</h3>
      </Marquee>,
    );

    const wrapper = container.firstElementChild as HTMLElement | null;
    expect(wrapper?.className).toContain("overflow-x-auto");
    expect(wrapper?.getAttribute("tabindex")).toBe("0");

    const hasMarqueeAnimation = Array.from(
      container.querySelectorAll("*"),
    ).some((el) =>
      (el.getAttribute("class") ?? "").includes("animate-[marquee"),
    );
    expect(hasMarqueeAnimation).toBe(false);
  });
});
