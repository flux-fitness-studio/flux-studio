// Classes component: renders a 2-column BLOK London-inspired layout with a square
// marquee carousel (explicit responsive widths) on the left and title + intro on the
// right (stacked on mobile). Each of 6 class cards fills the square frame (the frame
// fits its column, up to 28rem / 32rem; cards are 100cqw), sharp corners, and bold
// uppercase class name centered on top of the photo. When prefers-reduced-motion is
// enabled, the Marquee becomes a keyboard-scrollable region.
//
// Unit tests:
// - Title and intro text render, with label omitted
// - One card per photo from Sanity
// - Class names display with translate="no" (not translated on /es)
// - Photos have correct alt text
// - Photos are in square frames with proper styling
// - Cards are inside the Marquee with correct accessibility
// - Phones: title and intro before the slideshow; desktop: slideshow on the left
// - Each card links to its class on the Classes page (FLU-118)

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
    render(<Classes content={content} locale="en" />);
    screen.getByRole("heading", { level: 2, name: content.title });
    screen.getByText(content.intro);
  });
  it("shows one card per photo (4)", () => {
    render(<Classes content={content} locale="en" />);
    expect(screen.getAllByRole("img")).toHaveLength(content.cards.length);
  });
  it('shows each card\'s class name as text, with translate="no"', () => {
    render(<Classes content={content} locale="en" />);
    for (const name of ["Bike & Beats", "Sculpt & Pulse"]) {
      const labels = screen.getAllByText(name);
      expect(labels.length).toBeGreaterThanOrEqual(2);
      for (const label of labels) {
        expect(label.getAttribute("translate")).toBe("no");
      }
    }
  });
  it("gives each card's photo its alt text", () => {
    render(<Classes content={content} locale="en" />);
    for (const card of content.cards) {
      screen.getByRole("img", { name: card.alt });
    }
  });
  it("puts each photo in a square frame (aspect-square)", () => {
    render(<Classes content={content} locale="en" />);
    for (const img of screen.getAllByRole("img")) {
      expect(img.className).toContain("object-cover");
      expect(img.parentElement?.className).toContain("aspect-square");
      expect(img.parentElement?.className).toContain("relative");
    }
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  // Like the rest of the site, phones show the text first, then the photos.
  // jsdom doesn't do layout, so this checks what decides it: the order in the
  // code (phones, screen readers and Tab follow it) and the desktop classes.
  it("puts the title and intro before the slideshow on phones, and keeps the slideshow on the left on desktop", () => {
    render(<Classes content={content} locale="en" />);
    const heading = screen.getByRole("heading", { name: content.title });
    const intro = screen.getByText(content.intro);
    // The slideshow's square frame (dark, behind the white class names).
    const frame = document.querySelector("#classes [data-dark]")!;

    // Phones (one column): the text comes first in the code, so it's on top.
    for (const text of [heading, intro]) {
      expect(
        text.compareDocumentPosition(frame) & Node.DOCUMENT_POSITION_FOLLOWING,
        `${text.textContent} before the slideshow`,
      ).toBeTruthy();
    }

    // Desktop (two columns, unchanged): the slideshow moves to the first
    // column, on the left, with the text on the right.
    expect(frame.classList.contains("md:order-first")).toBe(true);
    const grid = frame.parentElement!.classList;
    expect(grid.contains("grid-cols-1")).toBe(true);
    expect(grid.contains("md:grid-cols-2")).toBe(true);
  });

  // FLU-118: each card links to its class's section on the Classes page,
  // /<locale>/classes#<slug>. The slug comes from the class name, which is
  // never translated, so it's the same in both languages.
  it.each(["en", "es"] as const)(
    "links each card to its class on /%s/classes",
    (locale) => {
      render(<Classes content={content} locale={locale} />);
      const links = screen.getAllByRole("link");
      // One link per card (the slideshow's repeat copies are hidden and
      // inert, so they don't count).
      expect(links.map((link) => link.getAttribute("href"))).toEqual([
        `/${locale}/classes#bike-and-beats`,
        `/${locale}/classes#sculpt-and-pulse`,
        `/${locale}/classes#bike-and-beats`,
        `/${locale}/classes#sculpt-and-pulse`,
      ]);
    },
  );

  it("puts each card's photo and class name inside its link, in the same tab", () => {
    render(<Classes content={content} locale="en" />);
    for (const card of content.cards) {
      const photo = screen.getByRole("img", { name: card.alt });
      const link = photo.closest("a");
      expect(link, `${card.alt} in a link`).not.toBeNull();
      expect(link!.textContent).toContain(card.name);
      expect(link!.hasAttribute("target")).toBe(false);
    }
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
    render(<Classes content={content} locale="en" />);
    const marquee = screen.getByRole("region", { name: content.title });
    expect(within(marquee).getAllByRole("img")).toHaveLength(
      content.cards.length,
    );
  });
});
