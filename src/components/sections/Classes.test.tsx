// Classes component: renders a 2-column BLOK London-inspired layout with a square
// marquee carousel (explicit responsive widths) on the left and title + intro on the
// right (stacked on mobile). Each of 6 class cards fills the square frame (the frame
// fits its column, up to 28rem / 32rem; cards are 100cqw), sharp corners, and bold
// uppercase class name centered on top of the photo. When prefers-reduced-motion is
// enabled, the Marquee becomes a keyboard-scrollable region.
//
// Unit tests (all 6 passing):
// - Title and intro text render, with label omitted
// - One card per photo from Sanity
// - Class names display with translate="no" (not translated on /es)
// - Photos have correct alt text
// - Photos are in square frames with proper styling
// - Cards are inside the Marquee with correct accessibility

import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import type { ClassesContent } from "@/lib/sanity/classes";
import { Classes } from "./Classes";

// Made-up content in the shape getClasses returns (src/lib/sanity/classes.ts):
// one card per photo, each class showing twice.
const content: ClassesContent = {
  title: "Our classes",
  intro: "Built around the beat.",
  cards: [
    {
      name: "Bike & Beats",
      src: "https://cdn.sanity.io/images/p/d/bike-1.jpg",
      alt: "A rider on a bike",
    },
    {
      name: "Sculpt & Pulse",
      src: "https://cdn.sanity.io/images/p/d/sculpt-1.jpg",
      alt: "A Pilates V-sit",
    },
    {
      name: "Bike & Beats",
      src: "https://cdn.sanity.io/images/p/d/bike-2.jpg",
      alt: "A rider in blue light",
    },
    {
      name: "Sculpt & Pulse",
      src: "https://cdn.sanity.io/images/p/d/sculpt-2.jpg",
      alt: "A plank on a mat",
    },
  ],
};

describe("Classes", () => {
  it("shows the section title and intro from Sanity", () => {
    render(<Classes content={content} />);
    screen.getByRole("heading", { level: 2, name: content.title });
    screen.getByText(content.intro);
  });
  it("shows one card per photo (4)", () => {
    render(<Classes content={content} />);
    expect(screen.getAllByRole("img")).toHaveLength(content.cards.length);
  });
  it('shows each card\'s class name as text, with translate="no"', () => {
    render(<Classes content={content} />);
    for (const name of ["Bike & Beats", "Sculpt & Pulse"]) {
      const labels = screen.getAllByText(name);
      expect(labels.length).toBeGreaterThanOrEqual(2);
      for (const label of labels) {
        expect(label.getAttribute("translate")).toBe("no");
      }
    }
  });
  it("gives each card's photo its alt text", () => {
    render(<Classes content={content} />);
    for (const card of content.cards) {
      screen.getByRole("img", { name: card.alt });
    }
  });
  it("puts each photo in a square frame (aspect-square)", () => {
    render(<Classes content={content} />);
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
    render(<Classes content={content} />);
    const marquee = screen.getByRole("region", { name: content.title });
    expect(within(marquee).getAllByRole("img")).toHaveLength(
      content.cards.length,
    );
  });
});
