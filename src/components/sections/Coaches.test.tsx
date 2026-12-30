// Coaches: the title, intro and coaches come from Sanity (getCoaches), already
// in the visitor's language.
import { describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { Coaches } from "./Coaches";

// A stand-in Marquee (the real one has its own tests). The real one repeats
// the cards in hidden copies to make the loop, so every name would show up
// twice. This one shows them once, inside a box the tests can find, and keeps
// the label it was given.
vi.mock("@/components/ui/Marquee", () => ({
  Marquee: ({
    children,
    ariaLabel,
  }: {
    children: ReactNode;
    ariaLabel?: string;
  }) => (
    <div data-testid="marquee" data-label={ariaLabel}>
      {children}
    </div>
  ),
}));

// Made-up coaches in the shape getCoaches gives.
const content = {
  title: "TEST TITLE",
  intro: "TEST INTRO",
  coaches: [
    {
      name: "Ana",
      src: "https://cdn.sanity.io/images/p/d/ana.jpg",
      alt: "ANA PORTRAIT",
      classes: ["Bike & Beats", "Sculpt & Pulse"],
      headCoach: true,
    },
    {
      name: "Leo",
      src: "https://cdn.sanity.io/images/p/d/leo.jpg",
      alt: "LEO PORTRAIT",
      classes: ["Strength & Tempo"],
      headCoach: false,
    },
  ],
};

// Each card is an item in a list, so screen readers say how many coaches
// there are.
function cards() {
  return screen.getAllByRole("listitem");
}

describe("Coaches", () => {
  // Section intros are Title + Intro only (decided 12-03).
  it("shows the section title and intro, with no label", () => {
    render(<Coaches content={content} />);
    screen.getByRole("heading", { level: 2, name: "TEST TITLE" });
    screen.getByText("TEST INTRO");
    expect(screen.queryByText("Coaches")).toBeNull();
  });

  // The owner writes the intro in Sanity with blank lines between paragraphs.
  // whitespace-pre-line keeps those line breaks on the page.
  it("keeps the intro's paragraph breaks (whitespace-pre-line)", () => {
    render(<Coaches content={content} />);
    expect(screen.getByText("TEST INTRO").className).toContain(
      "whitespace-pre-line",
    );
  });

  it("shows one card per coach, with the name", () => {
    render(<Coaches content={content} />);
    expect(cards()).toHaveLength(2);
    within(cards()[0]).getByText("Ana");
    within(cards()[1]).getByText("Leo");
  });

  // Each class on its own line, so long names don't wrap mid-name on phones.
  // Class names are never translated (decided 12-03), like the motto.
  it('shows each of the coach\'s classes on its own line, with translate="no"', () => {
    render(<Coaches content={content} />);
    for (const name of ["Bike & Beats", "Sculpt & Pulse"]) {
      const line = within(cards()[0]).getByText(name);
      expect(line.className).toContain("block");
      expect(line.closest('[translate="no"]')).not.toBeNull();
    }
    within(cards()[1]).getByText("Strength & Tempo");
  });

  // FLU-77: a browser translating the page turned "Blanca" into "White".
  // Coach names are never translated, like the class names under them and
  // the names on the Coaches page (CoachDirectory, CoachDialog).
  it('keeps each coach\'s name in its card title, with translate="no"', () => {
    render(<Coaches content={content} />);
    for (const [index, name] of ["Ana", "Leo"].entries()) {
      within(cards()[index]).getByRole("heading", { level: 3, name });
      const nameText = within(cards()[index]).getByText(name);
      expect(nameText.closest('[translate="no"]'), name).not.toBeNull();
    }
  });

  it("gives each portrait its alt text", () => {
    render(<Coaches content={content} />);
    expect(within(cards()[0]).getByRole("img").getAttribute("alt")).toBe(
      "ANA PORTRAIT",
    );
    expect(within(cards()[1]).getByRole("img").getAttribute("alt")).toBe(
      "LEO PORTRAIT",
    );
  });

  // The photo fills a square frame that's cut into a circle.
  it("shows each portrait in a round frame (rounded-full)", () => {
    render(<Coaches content={content} />);
    for (const card of cards()) {
      const frame = within(card).getByRole("img").parentElement;
      expect(frame?.className).toContain("aspect-square");
      expect(frame?.className).toContain("rounded-full");
    }
  });

  it("puts the cards inside the Marquee, labelled with the title", () => {
    render(<Coaches content={content} />);
    const marquee = screen.getByTestId("marquee");
    expect(marquee.getAttribute("data-label")).toBe("TEST TITLE");
    expect(within(marquee).getAllByRole("listitem")).toHaveLength(2);
  });

  // FLU-128 (Kanami): the cards stay as they are, not clickable, and a
  // "Meet the coaches" button under the slider goes to the Coaches page.
  // page.tsx only passes `link` once that page is published.
  describe("Meet the coaches (FLU-128)", () => {
    const link = { href: "/es/coaches", label: "TEST MEET THE COACHES" };

    it("links to the Coaches page, in the same tab, styled like the site's buttons", () => {
      render(<Coaches content={content} link={link} />);
      const button = screen.getByRole("link", {
        name: "TEST MEET THE COACHES",
      });
      expect(button.getAttribute("href")).toBe("/es/coaches");
      expect(button.hasAttribute("target")).toBe(false);
      expect(button.classList.contains("bg-brand-black")).toBe(true);
      expect(button.classList.contains("rounded-full")).toBe(true);
    });

    it("sits under the slider, not inside it", () => {
      render(<Coaches content={content} link={link} />);
      const marquee = screen.getByTestId("marquee");
      const button = screen.getByRole("link", {
        name: "TEST MEET THE COACHES",
      });
      expect(marquee.contains(button)).toBe(false);
      expect(
        marquee.compareDocumentPosition(button) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    });

    it("keeps the coach cards not clickable: no links or buttons in them", () => {
      render(<Coaches content={content} link={link} />);
      for (const card of cards()) {
        expect(within(card).queryByRole("link")).toBeNull();
        expect(within(card).queryByRole("button")).toBeNull();
      }
      // The button is the section's only link.
      expect(screen.getAllByRole("link")).toHaveLength(1);
    });

    it("isn't there without a link", () => {
      render(<Coaches content={content} />);
      expect(screen.queryByRole("link")).toBeNull();
    });
  });

  // The Studio's Head coach switch (Ana in the fake content): a "Head coach"
  // label under their name, on their card only.
  describe("the head coach", () => {
    it("has the Head coach label on their card, and no one else does", () => {
      render(<Coaches content={content} headCoachLabel="TEST HEAD COACH" />);
      within(cards()[0]).getByText("TEST HEAD COACH");
      expect(within(cards()[1]).queryByText("TEST HEAD COACH")).toBeNull();
    });

    it("shows no Head coach label without one", () => {
      render(<Coaches content={content} />);
      expect(screen.queryByText("TEST HEAD COACH")).toBeNull();
    });
  });
});
