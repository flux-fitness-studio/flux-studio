// ClassDetails: the Classes page's sections, one per class (FLU-118), with
// the photo on alternating sides on desktop. Each section has the id the
// "See more ↓" links and the Home page's cards point to (#bike-and-beats).
// Inside: the name, category, length (only when durationMinutes is set),
// description, "Who it's for" and a Book button to Fitco's schedule.
// Fake text only (CONTRIBUTING.md); class names are made up.
import { describe, expect, it } from "vitest";
import { render, within } from "@testing-library/react";
import type { ClassDetail } from "@/lib/sanity/classesPage";
import { fitcoScheduleUrl } from "@/lib/site";
import { ClassDetails } from "./ClassDetails";

function fakeClass(
  name: string,
  n: number,
  durationMinutes?: number,
): ClassDetail {
  return {
    name,
    category: `TEST CATEGORY ${n}`,
    durationMinutes,
    cardText: `TEST CARD TEXT ${n}`,
    description: `TEST DESCRIPTION ${n}`,
    whoFor: `TEST WHO FOR ${n}`,
    cardPhoto: {
      src: `https://cdn.sanity.io/images/p/d/card-${n}.jpg`,
      alt: `TEST CARD PHOTO ${n}`,
    },
    sectionPhoto: {
      src: `https://cdn.sanity.io/images/p/d/section-${n}.jpg`,
      alt: `TEST SECTION PHOTO ${n}`,
    },
  };
}

// The third class has no length entered in Sanity.
const classes = [
  fakeClass("Bike & Beats", 1, 45),
  fakeClass("Strength & Tempo", 2, 50),
  fakeClass("Sculpt & Pulse", 3),
];
const labels = {
  whoFor: "TEST WHO FOR LABEL",
  book: "TEST BOOK",
  minutes: "TEST MIN",
};
const slugs = ["bike-and-beats", "strength-and-tempo", "sculpt-and-pulse"];

function renderDetails() {
  render(<ClassDetails classes={classes} labels={labels} />);
}

// The class's own section, found by the id the links point to.
function sectionOf(slug: string) {
  const section = document.getElementById(slug);
  expect(section, `section #${slug}`).not.toBeNull();
  return section!;
}

describe("ClassDetails", () => {
  it("has one section per class, in order, with the id the links point to", () => {
    renderDetails();
    const sections = slugs.map(sectionOf);
    // The id sits just outside the class's <section>, on the wrapper that
    // also holds the sand line above it.
    for (const section of sections) {
      expect(section.querySelector("section"), "its <section>").not.toBeNull();
    }
    // In the same order as the classes (Sanity's Order field).
    for (let i = 1; i < sections.length; i++) {
      expect(
        sections[i - 1].compareDocumentPosition(sections[i]) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    }
  });

  // Sticky note: h1 once for the page title, an h2 per class section.
  it("names each section after its class (an h2, never translated)", () => {
    renderDetails();
    for (const [index, item] of classes.entries()) {
      const section = within(sectionOf(slugs[index]));
      const heading = section.getByRole("heading", {
        level: 2,
        name: item.name,
      });
      expect(heading.querySelector('[translate="no"]')).not.toBeNull();
    }
  });

  it("shows each class's category, description, section photo and 'Who it's for'", () => {
    renderDetails();
    for (const [index] of classes.entries()) {
      const n = index + 1;
      const section = within(sectionOf(slugs[index]));
      section.getByText(`TEST CATEGORY ${n}`);
      section.getByText(`TEST DESCRIPTION ${n}`);
      section.getByRole("img", { name: `TEST SECTION PHOTO ${n}` });
      section.getByText("TEST WHO FOR LABEL");
      section.getByText(`TEST WHO FOR ${n}`);
    }
  });

  // durationMinutes is optional in Sanity: "45 min" only when it's set.
  it("shows the length when durationMinutes is set", () => {
    renderDetails();
    within(sectionOf("bike-and-beats")).getByText("45 TEST MIN");
    within(sectionOf("strength-and-tempo")).getByText("50 TEST MIN");
  });

  it("leaves the length out when durationMinutes isn't set", () => {
    renderDetails();
    const section = sectionOf("sculpt-and-pulse");
    expect(section.textContent).not.toContain("TEST MIN");
    expect(section.textContent).not.toContain("undefined");
  });

  // Every Book button goes to Fitco's schedule (no per-class Fitco link), in
  // a new tab like the rest of the site's Fitco links.
  it("has a Book button per class, to Fitco's schedule in a new tab", () => {
    renderDetails();
    for (const [index, item] of classes.entries()) {
      const book = within(sectionOf(slugs[index])).getByRole("link", {
        name: `TEST BOOK ${item.name}`,
      });
      expect(book.getAttribute("href")).toBe(fitcoScheduleUrl);
      expect(book.getAttribute("target")).toBe("_blank");
      expect(book.getAttribute("rel")).toBe("noopener noreferrer");
    }
  });

  // Live bug (12-23): the button read "BOOKBIKE & BEATS". Button is
  // inline-flex, so "Book " and the class name were two flex items, and a
  // flex item loses its trailing space. jsdom has no layout (the name above
  // still read fine), so this checks what decides it: the label is a single
  // piece inside the button, with the space inside it.
  it("keeps the space between Book and the class name (one piece of text in the button)", () => {
    renderDetails();
    for (const [index, item] of classes.entries()) {
      const book = within(sectionOf(slugs[index])).getByRole("link", {
        name: `TEST BOOK ${item.name}`,
      });
      // Everything inside the button, leaving out empty whitespace.
      const pieces = [...book.childNodes].filter(
        (node) =>
          node.nodeType === Node.ELEMENT_NODE || node.textContent?.trim(),
      );
      expect(pieces, `${item.name}: pieces in the button`).toHaveLength(1);
      expect(pieces[0].textContent).toBe(`TEST BOOK ${item.name}`);
      // The class name inside it still isn't translated.
      expect(
        (pieces[0] as Element).querySelector('[translate="no"]')?.textContent,
      ).toBe(item.name);
    }
  });

  // The Header is fixed (64px tall on phones, 80px from md), so a jump to
  // #bike-and-beats stops just below it instead of under it.
  it("stops a jump to a class just below the fixed Header", () => {
    renderDetails();
    for (const slug of slugs) {
      const target = sectionOf(slug).classList;
      expect(target.contains("scroll-mt-16"), `${slug}: scroll-mt-16`).toBe(
        true,
      );
      expect(
        target.contains("md:scroll-mt-20"),
        `${slug}: md:scroll-mt-20`,
      ).toBe(true);
    }
  });

  // Desktop: photo and text side by side, the photo switching sides from one
  // class to the next. Phones: one column. jsdom has no layout, so this
  // checks the classes that decide it.
  it("puts the photo on alternating sides on desktop", () => {
    renderDetails();
    const photoBoxes = classes.map((_, index) => {
      const photo = within(sectionOf(slugs[index])).getByRole("img");
      return photo.parentElement!.classList;
    });
    expect(photoBoxes[0].contains("md:order-last")).toBe(false);
    expect(photoBoxes[1].contains("md:order-last")).toBe(true);
    expect(photoBoxes[2].contains("md:order-last")).toBe(false);
  });

  // FLU-133: the sand line above each class stays inside the 1200px column,
  // like the page's top line (not edge to edge). jsdom has no layout, so
  // this checks the classes that decide it: Section's gutters on the
  // wrapper, max-w-content and mx-auto on the line.
  it("keeps the sand line above each class inside the 1200px column", () => {
    renderDetails();
    for (const slug of slugs) {
      const wrapper = sectionOf(slug).firstElementChild as HTMLElement;
      expect(wrapper.getAttribute("aria-hidden"), `${slug} hidden`).toBe(
        "true",
      );
      for (const name of ["px-gutter", "md:px-gutter-lg"]) {
        expect(wrapper.classList.contains(name), `${slug}: ${name}`).toBe(true);
      }
      const line = wrapper.firstElementChild as HTMLElement;
      for (const name of [
        "h-px",
        "bg-brand-sand",
        "max-w-content",
        "mx-auto",
      ]) {
        expect(line.classList.contains(name), `${slug}: ${name}`).toBe(true);
      }
    }
  });
});
