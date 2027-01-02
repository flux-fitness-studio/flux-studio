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
// - Each card links to its class on the Classes page (FLU-118), but only
//   when that class has a section there (sectionSlugs)
// - "Explore all classes" under the carousel (FLU-128), only when page.tsx
//   passes `link`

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

// The classes with a section on the Classes page (from getClassesPage).
const onPage = ["bike-and-beats", "sculpt-and-pulse"];

describe("Classes", () => {
  it("shows the section title and intro from Sanity", () => {
    render(<Classes content={content} locale="en" sectionSlugs={onPage} />);
    screen.getByRole("heading", { level: 2, name: content.title });
    screen.getByText(content.intro);
  });
  it("shows one card per photo (4)", () => {
    render(<Classes content={content} locale="en" sectionSlugs={onPage} />);
    expect(screen.getAllByRole("img")).toHaveLength(content.cards.length);
  });
  it('shows each card\'s class name as text, with translate="no"', () => {
    render(<Classes content={content} locale="en" sectionSlugs={onPage} />);
    for (const name of ["Bike & Beats", "Sculpt & Pulse"]) {
      const labels = screen.getAllByText(name);
      expect(labels.length).toBeGreaterThanOrEqual(2);
      for (const label of labels) {
        expect(label.getAttribute("translate")).toBe("no");
      }
    }
  });
  it("gives each card's photo its alt text", () => {
    render(<Classes content={content} locale="en" sectionSlugs={onPage} />);
    for (const card of content.cards) {
      screen.getByRole("img", { name: card.alt });
    }
  });
  it("puts each photo in a square frame (aspect-square)", () => {
    render(<Classes content={content} locale="en" sectionSlugs={onPage} />);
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
    render(<Classes content={content} locale="en" sectionSlugs={onPage} />);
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

    // Desktop (two columns, unchanged): the slideshow's square moves to the
    // first column, on the left, with the text (and "Explore all classes",
    // 01-02) on the right.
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
      render(
        <Classes content={content} locale={locale} sectionSlugs={onPage} />,
      );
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
    render(<Classes content={content} locale="en" sectionSlugs={onPage} />);
    for (const card of content.cards) {
      const photo = screen.getByRole("img", { name: card.alt });
      const link = photo.closest("a");
      expect(link, `${card.alt} in a link`).not.toBeNull();
      expect(link!.textContent).toContain(card.name);
      expect(link!.hasAttribute("target")).toBe(false);
    }
  });

  // A card only links to the Classes page when its class has a section
  // there, so nobody lands on a 404 or a missing #anchor.
  it("leaves a card unlinked when its class has no section on the Classes page", () => {
    render(
      <Classes
        content={content}
        locale="en"
        sectionSlugs={["bike-and-beats"]}
      />,
    );
    expect(
      screen.getAllByRole("link").map((link) => link.getAttribute("href")),
    ).toEqual(["/en/classes#bike-and-beats", "/en/classes#bike-and-beats"]);
    for (const alt of ["A Pilates V-sit", "A plank on a mat"]) {
      const photo = screen.getByRole("img", { name: alt });
      expect(photo.closest("a"), `${alt} not in a link`).toBeNull();
      // Same card, same layout, just not a link.
      const card = photo.parentElement!;
      expect(card.tagName).toBe("DIV");
      for (const name of [
        "relative",
        "block",
        "aspect-square",
        "w-[100cqw]",
        "shrink-0",
      ]) {
        expect(card.classList.contains(name), name).toBe(true);
      }
    }
  });

  it("leaves every card unlinked while the Classes page isn't published", () => {
    render(<Classes content={content} locale="en" sectionSlugs={[]} />);
    expect(screen.queryAllByRole("link")).toHaveLength(0);
    expect(screen.getAllByRole("img")).toHaveLength(content.cards.length);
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
    render(<Classes content={content} locale="en" sectionSlugs={onPage} />);
    const marquee = screen.getByRole("region", { name: content.title });
    expect(within(marquee).getAllByRole("img")).toHaveLength(
      content.cards.length,
    );
  });

  // FLU-128: a button under the carousel to the whole Classes page. page.tsx
  // only passes `link` once that page is published.
  describe("Explore all classes (FLU-128)", () => {
    const link = { href: "/es/classes", label: "TEST EXPLORE ALL" };

    it("links to the Classes page, in the same tab, styled like the site's buttons", () => {
      render(
        <Classes
          content={content}
          locale="es"
          sectionSlugs={onPage}
          link={link}
        />,
      );
      const button = screen.getByRole("link", { name: "TEST EXPLORE ALL" });
      expect(button.getAttribute("href")).toBe("/es/classes");
      expect(button.hasAttribute("target")).toBe(false);
      // Button's primary look: the black pill.
      expect(button.classList.contains("bg-brand-black")).toBe(true);
      expect(button.classList.contains("rounded-full")).toBe(true);
    });

    // 01-02: nothing else on the site is centred, so the button sits in the
    // text column, under the intro, on the left at its own width. Phones:
    // heading, intro, button, then the carousel.
    it("sits in the text column under the intro, left-aligned, before the carousel", () => {
      render(
        <Classes
          content={content}
          locale="en"
          sectionSlugs={onPage}
          link={{ href: "/en/classes", label: "TEST EXPLORE ALL" }}
        />,
      );
      const frame = document.querySelector("#classes [data-dark]")!;
      const intro = screen.getByText(content.intro);
      const button = screen.getByRole("link", { name: "TEST EXPLORE ALL" });
      expect(frame.contains(button)).toBe(false);
      expect(intro.parentElement!.contains(button)).toBe(true);
      expect(
        intro.compareDocumentPosition(button) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
      expect(
        button.compareDocumentPosition(frame) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
      // Button takes no className, so a wrapper keeps it at its own width.
      expect(button.parentElement!.classList.contains("self-start")).toBe(true);
    });

    it("keeps the cards' own links to their class sections", () => {
      render(
        <Classes
          content={content}
          locale="en"
          sectionSlugs={onPage}
          link={{ href: "/en/classes", label: "TEST EXPLORE ALL" }}
        />,
      );
      const hrefs = screen
        .getAllByRole("link")
        .map((item) => item.getAttribute("href"));
      // The button comes first now: it's in the text, before the carousel.
      expect(hrefs).toEqual([
        "/en/classes",
        "/en/classes#bike-and-beats",
        "/en/classes#sculpt-and-pulse",
        "/en/classes#bike-and-beats",
        "/en/classes#sculpt-and-pulse",
      ]);
    });

    it("isn't there without a link", () => {
      render(<Classes content={content} locale="en" sectionSlugs={onPage} />);
      expect(
        screen.queryByRole("link", { name: "TEST EXPLORE ALL" }),
      ).toBeNull();
      expect(
        screen
          .getAllByRole("link")
          .every((item) => item.getAttribute("href")!.includes("#")),
      ).toBe(true);
    });
  });
});
