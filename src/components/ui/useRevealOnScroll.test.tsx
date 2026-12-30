// useRevealOnScroll and RevealOnScroll: the Wellness treatments fade up as
// they're scrolled to (FLU-130, Kanami's PR #112 review). jsdom has no
// IntersectionObserver and no layout, so both are faked here: a fake
// observer we can "scroll" by hand, and a box placed above or below the
// screen.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { RevealOnScroll } from "./RevealOnScroll";

// The observers the hook made, so a test can say "now it's on screen".
let observers: FakeObserver[] = [];

class FakeObserver {
  observed: Element[] = [];
  disconnected = false;
  constructor(
    public callback: IntersectionObserverCallback,
    public options?: IntersectionObserverInit,
  ) {
    observers.push(this);
  }
  observe(element: Element) {
    this.observed.push(element);
  }
  unobserve() {}
  disconnect() {
    this.disconnected = true;
  }
  takeRecords() {
    return [];
  }
  // Calls the hook back as if the box had scrolled in (or not).
  fire(isIntersecting: boolean) {
    act(() =>
      this.callback(
        [{ isIntersecting } as IntersectionObserverEntry],
        this as unknown as IntersectionObserver,
      ),
    );
  }
}

function setReducedMotion(reduce: boolean) {
  vi.stubGlobal(
    "matchMedia",
    vi.fn((query: string) => ({
      matches: reduce && query === "(prefers-reduced-motion: reduce)",
      media: query,
    })),
  );
}

// Where the box is when the page opens: its top, in px from the top of the
// screen (jsdom's window is 768px tall).
function placeBoxAt(top: number) {
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({
    top,
  } as DOMRect);
}

function renderBox() {
  return render(
    <RevealOnScroll className="TEST-GRID">
      <p>TEST TREATMENT</p>
    </RevealOnScroll>,
  );
}

function box() {
  return screen.getByText("TEST TREATMENT").parentElement!;
}

beforeEach(() => {
  observers = [];
  vi.stubGlobal("IntersectionObserver", FakeObserver);
  setReducedMotion(false);
  placeBoxAt(2000);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("RevealOnScroll", () => {
  // The page the server sends, and the page without JavaScript.
  it("is visible on the server's page (no JavaScript)", () => {
    const html = renderToString(
      <RevealOnScroll>
        <p>TEST TREATMENT</p>
      </RevealOnScroll>,
    );
    expect(html).toContain('data-reveal="shown"');
    expect(html).not.toContain("hidden");
  });

  // A "use client" file may only hand components to Server Components:
  // anything else arrives as a stand-in function. The class strings live in
  // revealClasses.ts for that reason (seen in Chrome: class="function…").
  it("exports only the component from its client file", async () => {
    expect(Object.keys(await import("./RevealOnScroll"))).toEqual([
      "RevealOnScroll",
    ]);
  });

  it("is the group the parts inside follow, with its own classes", () => {
    renderBox();
    expect(box().classList.contains("group/reveal")).toBe(true);
    expect(box().classList.contains("TEST-GRID")).toBe(true);
  });

  it("hides a box below the screen, then reveals it once it's scrolled to", () => {
    renderBox();
    expect(box().getAttribute("data-reveal")).toBe("hidden");
    expect(observers).toHaveLength(1);
    const [observer] = observers;
    expect(observer.observed).toEqual([box()]);
    // Triggers a little way onto the screen, so the fade is seen.
    expect(observer.options?.rootMargin).toBe("0px 0px -10% 0px");

    observer.fire(false);
    expect(box().getAttribute("data-reveal")).toBe("hidden");

    observer.fire(true);
    expect(box().getAttribute("data-reveal")).toBe("revealed");
    // Once: it stops watching, so scrolling back up doesn't hide it again.
    expect(observer.disconnected).toBe(true);
  });

  it("leaves a box that's already on screen as it is (no flash)", () => {
    placeBoxAt(100);
    renderBox();
    expect(box().getAttribute("data-reveal")).toBe("shown");
    expect(observers).toHaveLength(0);
  });

  it("never hides anything with reduced motion", () => {
    setReducedMotion(true);
    renderBox();
    expect(box().getAttribute("data-reveal")).toBe("shown");
    expect(observers).toHaveLength(0);
  });

  it("shows everything without IntersectionObserver (old browsers)", () => {
    vi.stubGlobal("IntersectionObserver", undefined);
    renderBox();
    expect(box().getAttribute("data-reveal")).toBe("shown");
  });

  it("shows everything when the browser can't be asked about motion", () => {
    vi.stubGlobal("matchMedia", undefined);
    renderBox();
    expect(box().getAttribute("data-reveal")).toBe("shown");
    expect(observers).toHaveLength(0);
  });

  it("stops watching when it leaves the page", () => {
    const { unmount } = renderBox();
    const [observer] = observers;
    expect(observer.disconnected).toBe(false);
    unmount();
    expect(observer.disconnected).toBe(true);
  });
});
