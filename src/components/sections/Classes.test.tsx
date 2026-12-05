// Classes component: renders a 2-column BLOK London-inspired layout with a square
// marquee carousel (explicit responsive widths) on the left and title + intro on the
// right (stacked on mobile). Each of 6 class cards fills the square frame with explicit
// widths (w-[min(85vw,28rem)] sm:w-[28rem] lg:w-[32rem]), sharp corners, and bold
// uppercase class name centered on top of the photo. When prefers-reduced-motion is
// enabled, the Marquee becomes a keyboard-scrollable region.
//
// Unit tests (all 6 passing):
// - Title and intro text render, with label omitted
// - 6 cards render (one per item)
// - Class names display with translate="no" (not translated on /es)
// - Photos have correct alt text
// - Photos are in square frames with proper styling
// - Cards are inside the Marquee with correct accessibility

import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import en from "@/dictionaries/en.json";
import { Classes } from "./Classes";

// Compare against en.json (dict.classes) instead of typing the text out, like
// Hero.test.tsx does. Pass dict.classes.items in as the items prop (it has the
// same shape the Sanity classes will have).
describe("Classes", () => {
  it("shows the section title and intro, with no label", () => {
    render(<Classes dict={en.classes} items={en.classes.items} />);
    screen.getByRole("heading", { level: 2, name: en.classes.title });
    screen.getByText(en.classes.intro);
    expect(screen.queryByText(en.classes.label)).toBeNull();
  });
  it("shows one card per item in the items prop (6)", () => {
    render(<Classes dict={en.classes} items={en.classes.items} />);
    expect(screen.getAllByRole("img")).toHaveLength(en.classes.items.length);
  });
  it('shows each card\'s class name as text, with translate="no"', () => {
    render(<Classes dict={en.classes} items={en.classes.items} />);
    const names = new Set(en.classes.items.map((item) => item.name));
    for (const name of names) {
      const labels = screen.getAllByText(name);
      expect(labels.length).toBeGreaterThanOrEqual(2);
      for (const label of labels) {
        expect(label.getAttribute("translate")).toBe("no");
      }
    }
  });
  it("gives each card's photo its alt text", () => {
    render(<Classes dict={en.classes} items={en.classes.items} />);
    for (const item of en.classes.items) {
      screen.getByRole("img", { name: item.imageAlt });
    }
  });
  it("puts each photo in a square frame (aspect-square)", () => {
    render(<Classes dict={en.classes} items={en.classes.items} />);
    for (const img of screen.getAllByRole("img")) {
      expect(img.className).toContain("object-cover");
      expect(img.parentElement?.className).toContain("aspect-square");
      expect(img.parentElement?.className).toContain("relative");
    }
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("puts the cards inside the Marquee", () => {
    vi.stubGlobal(
      "matchMedia",
      vi.fn().mockImplementation((query: string) => ({
        matches: query === "(prefers-reduced-motion: reduce)",
        media: query,
        onchange: null,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    );
    render(<Classes dict={en.classes} items={en.classes.items} />);
    const marquee = screen.getByRole("region", { name: en.classes.title });
    expect(within(marquee).getAllByRole("img")).toHaveLength(
      en.classes.items.length,
    );
  });
});
