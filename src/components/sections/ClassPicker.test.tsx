// ClassPicker: the Classes page's "Choose your class" cards (FLU-118, from
// Kanami's sticky note on the mock-up, FLU-117). One card per class, with its
// card photo and name.
// - A real <button aria-expanded>: the first tap (or Enter) opens a card, the
//   second closes it. Open, it shows the card text and "See more ↓", a link
//   down to the class's section on the same page (#id).
// - The card text stays in the HTML while closed: faded out (opacity-0) and
//   not clickable (pointer-events-none), never unmounted, `hidden` or
//   display: none. Closed, it's also inert, so Tab and screen readers skip
//   the invisible "See more ↓".
// - Overlay on the photo: brand-black only, 25% resting, 70% when open or
//   hovered. Hover uses Tailwind's hover variants, which only apply on
//   devices that can hover, so a tap on a phone doesn't stick.
// - Phones: a horizontal swipe row (each card 82% wide, snapping); desktop:
//   3 columns.
// Fake text only (CONTRIBUTING.md); class names are made up.
import { describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ClassDetail } from "@/lib/sanity/classesPage";
import { ClassPicker } from "./ClassPicker";

function fakeClass(name: string, n: number): ClassDetail {
  return {
    name,
    category: `TEST CATEGORY ${n}`,
    durationMinutes: 45,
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

const classes = [
  fakeClass("Bike & Beats", 1),
  fakeClass("Strength & Tempo", 2),
  fakeClass("Sculpt & Pulse", 3),
];
const labels = { title: "TEST CHOOSE", seeMore: "TEST SEE MORE" };

function renderPicker() {
  render(<ClassPicker classes={classes} labels={labels} />);
}

// The card toggles: the buttons that open and close a card.
function toggles() {
  return screen
    .getAllByRole("button")
    .filter((button) => button.hasAttribute("aria-expanded"));
}

function toggleFor(name: string) {
  const toggle = toggles().find((button) => button.textContent?.includes(name));
  expect(toggle, `toggle for ${name}`).toBeDefined();
  return toggle!;
}

// The part a toggle opens and closes (its aria-controls).
function panelOf(toggle: HTMLElement) {
  const id = toggle.getAttribute("aria-controls");
  expect(id, "aria-controls").toBeTruthy();
  const panel = document.getElementById(id!);
  expect(panel, `panel #${id}`).not.toBeNull();
  return panel!;
}

// The dark layer over the card photo.
function overlayOf(toggle: HTMLElement) {
  const overlay = toggle.querySelector<HTMLElement>("[data-overlay]");
  expect(overlay, "overlay").not.toBeNull();
  return overlay!.classList;
}

// Closed: still in the HTML, faded out, not clickable, skipped by Tab and
// screen readers. Never removed, hidden or display: none.
function expectClosed(toggle: HTMLElement, cardText: string) {
  expect(toggle.getAttribute("aria-expanded")).toBe("false");
  const panel = panelOf(toggle);
  expect(panel.textContent).toContain(cardText);
  expect(panel.classList.contains("opacity-0")).toBe(true);
  expect(panel.classList.contains("pointer-events-none")).toBe(true);
  expect(panel.hasAttribute("inert")).toBe(true);
  expect(panel.closest("[hidden]")).toBeNull();
  expect(panel.classList.contains("hidden")).toBe(false);
  expect(panel.style.display).not.toBe("none");
}

function expectOpen(toggle: HTMLElement, cardText: string) {
  expect(toggle.getAttribute("aria-expanded")).toBe("true");
  const panel = panelOf(toggle);
  expect(panel.textContent).toContain(cardText);
  expect(panel.classList.contains("opacity-100")).toBe(true);
  expect(panel.classList.contains("opacity-0")).toBe(false);
  expect(panel.classList.contains("pointer-events-none")).toBe(false);
  expect(panel.hasAttribute("inert")).toBe(false);
}

describe("ClassPicker", () => {
  it("shows the 'Choose your class' heading from the dictionary", () => {
    renderPicker();
    screen.getByRole("heading", { level: 2, name: "TEST CHOOSE" });
  });

  it("shows one card per class, each with its card photo and name (never translated)", () => {
    renderPicker();
    expect(toggles()).toHaveLength(3);
    for (const [index, item] of classes.entries()) {
      const toggle = toggleFor(item.name);
      expect(toggle.tagName).toBe("BUTTON");
      within(toggle).getByRole("img", { name: `TEST CARD PHOTO ${index + 1}` });
      const name = within(toggle).getByText(item.name);
      expect(name.getAttribute("translate")).toBe("no");
    }
  });

  // The photo sits inside the button, so without a label the button's name
  // would start with the long photo alt text. aria-labelledby makes screen
  // readers say just the class name and its category.
  it("names each card by its class name and category, not its photo", () => {
    renderPicker();
    for (const [index, item] of classes.entries()) {
      const toggle = screen.getByRole("button", {
        name: `${item.name} TEST CATEGORY ${index + 1}`,
      });
      expect(toggle.getAttribute("aria-expanded")).toBe("false");
      const ids = toggle.getAttribute("aria-labelledby")?.split(" ") ?? [];
      expect(ids.map((id) => document.getElementById(id)?.textContent)).toEqual(
        [item.name, `TEST CATEGORY ${index + 1}`],
      );
    }
  });

  it("starts with every card closed, with its card text still in the HTML", () => {
    renderPicker();
    for (const [index, item] of classes.entries()) {
      expectClosed(toggleFor(item.name), `TEST CARD TEXT ${index + 1}`);
    }
    // Each closed card's "See more ↓" is in the HTML too, inside its inert
    // panel (so Tab and screen readers skip it). Role queries don't know
    // about inert, so this looks for the link itself.
    for (const toggle of toggles()) {
      const link = panelOf(toggle).querySelector("a");
      expect(link?.textContent).toContain("TEST SEE MORE");
    }
  });

  it("opens a card on the first tap, showing its card text and a See more link to its section", async () => {
    renderPicker();
    const toggle = toggleFor("Bike & Beats");
    await userEvent.click(toggle);

    expectOpen(toggle, "TEST CARD TEXT 1");
    const seeMore = within(panelOf(toggle)).getByRole("link", {
      name: /TEST SEE MORE/,
    });
    // Down to the class's own section, on the same page.
    expect(seeMore.getAttribute("href")).toBe("#bike-and-beats");
  });

  // The ↓ is drawn as an icon hidden from screen readers (like "See prices
  // ↗"), so they say "See more", not "See more down arrow".
  it("shows a down arrow after See more, hidden from screen readers", async () => {
    renderPicker();
    const toggle = toggleFor("Bike & Beats");
    await userEvent.click(toggle);
    const seeMore = within(panelOf(toggle)).getByRole("link", {
      name: "TEST SEE MORE",
    });
    const arrow = seeMore.querySelector('[aria-hidden="true"]');
    expect(arrow, "arrow").not.toBeNull();
    expect(arrow!.tagName.toLowerCase()).toBe("svg");
    expect(seeMore.textContent).toBe("TEST SEE MORE");
  });

  it("closes the card on the second tap, keeping its text in the HTML", async () => {
    renderPicker();
    const toggle = toggleFor("Bike & Beats");
    await userEvent.click(toggle);
    await userEvent.click(toggle);

    expectClosed(toggle, "TEST CARD TEXT 1");
  });

  it("opens only the card that was tapped", async () => {
    renderPicker();
    await userEvent.click(toggleFor("Strength & Tempo"));

    expectOpen(toggleFor("Strength & Tempo"), "TEST CARD TEXT 2");
    expectClosed(toggleFor("Bike & Beats"), "TEST CARD TEXT 1");
    expectClosed(toggleFor("Sculpt & Pulse"), "TEST CARD TEXT 3");
    expect(
      within(panelOf(toggleFor("Strength & Tempo")))
        .getByRole("link", { name: /TEST SEE MORE/ })
        .getAttribute("href"),
    ).toBe("#strength-and-tempo");
  });

  it("opens with the keyboard too (Enter on the card)", async () => {
    renderPicker();
    const toggle = toggleFor("Sculpt & Pulse");
    toggle.focus();
    await userEvent.keyboard("{Enter}");
    expectOpen(toggle, "TEST CARD TEXT 3");
  });

  // Brand colours only (BRAND.md): a brand-black layer, 25% at rest, 70%
  // when open or hovered. Tailwind's hover variants only apply on devices
  // that can hover, so a tap on a phone doesn't leave a card dark.
  // The mock-up's badge in each card's top right corner: a + while it's
  // closed that turns into an × when it opens (the same icon, rotated 45°),
  // so visitors can see the card opens. Decoration only: the button's
  // aria-expanded already says whether it's open.
  describe("the + / × badge", () => {
    function badgeOf(toggle: HTMLElement) {
      const badge = toggle.querySelector<HTMLElement>("[data-badge]");
      expect(badge, "badge").not.toBeNull();
      return badge!;
    }

    it("shows a + on every closed card, hidden from screen readers", () => {
      renderPicker();
      for (const toggle of toggles()) {
        const badge = badgeOf(toggle);
        expect(badge.getAttribute("aria-hidden")).toBe("true");
        expect(badge.classList.contains("rotate-45")).toBe(false);
        // A plus: one vertical and one horizontal line.
        expect(badge.querySelector("svg path")?.getAttribute("d")).toBe(
          "M12 5v14M5 12h14",
        );
      }
    });

    it("turns the + into an × when the card opens, and back when it closes", async () => {
      renderPicker();
      const toggle = toggleFor("Bike & Beats");
      await userEvent.click(toggle);
      expect(badgeOf(toggle).classList.contains("rotate-45")).toBe(true);
      // Only the opened card.
      expect(
        badgeOf(toggleFor("Sculpt & Pulse")).classList.contains("rotate-45"),
      ).toBe(false);
      await userEvent.click(toggle);
      expect(badgeOf(toggle).classList.contains("rotate-45")).toBe(false);
    });

    it("turns smoothly, except with reduced motion", () => {
      renderPicker();
      const badge = badgeOf(toggles()[0]).classList;
      for (const name of [
        "transition-transform",
        "duration-300",
        "motion-reduce:transition-none",
      ]) {
        expect(badge.contains(name), name).toBe(true);
      }
    });

    it("sits in the card's top right corner, in brand colours", () => {
      renderPicker();
      const badge = badgeOf(toggles()[0]);
      // In the name's row, after the name (justify-between pushes it right).
      const row = badge.parentElement!;
      expect(row.classList.contains("justify-between")).toBe(true);
      expect(row.firstElementChild?.textContent).toBe("Bike & Beats");
      expect(badge.outerHTML).not.toMatch(/#[0-9a-f]{3,8}\b|rgb|hsl/i);
      expect(badge.className).toMatch(/border-brand-white/);
    });
  });

  describe("the photo overlay", () => {
    it("is brand-black at 25% at rest, darkening to 70% on hover", () => {
      renderPicker();
      for (const toggle of toggles()) {
        const overlay = overlayOf(toggle);
        expect(overlay.contains("bg-brand-black/25")).toBe(true);
        expect(overlay.contains("group-hover:bg-brand-black/70")).toBe(true);
        expect(overlay.contains("bg-brand-black/70")).toBe(false);
        // The card is the hover group.
        expect(toggle.classList.contains("group")).toBe(true);
      }
    });

    it("is brand-black at 70% while the card is open, and back to 25% once closed", async () => {
      renderPicker();
      const toggle = toggleFor("Bike & Beats");
      await userEvent.click(toggle);
      expect(overlayOf(toggle).contains("bg-brand-black/70")).toBe(true);
      expect(overlayOf(toggle).contains("bg-brand-black/25")).toBe(false);
      await userEvent.click(toggle);
      expect(overlayOf(toggle).contains("bg-brand-black/25")).toBe(true);
    });

    it("uses only brand colours, and hover only through Tailwind's hover variants", () => {
      renderPicker();
      for (const toggle of toggles()) {
        const html = toggle.outerHTML;
        // No plain Tailwind colours (bg-black, text-white, …), hex or rgb.
        expect(html).not.toMatch(
          /\b(bg|text|from|to|via)-(black|white|gray|neutral|zinc|slate|stone)\b/,
        );
        expect(html).not.toMatch(/#[0-9a-f]{3,8}\b|rgb|hsl/i);
        // No colour change on tap or focus that would stick on a phone.
        expect(html).not.toMatch(/\b(active|focus):bg-/);
      }
    });
  });

  // Phones: one row you swipe sideways, a card and a bit of the next in view.
  // Desktop: 3 columns. jsdom has no layout, so this checks the classes.
  it("lays the cards out as a swipe row on phones and 3 columns on desktop", () => {
    renderPicker();
    const list = screen.getByRole("list");
    for (const name of [
      "flex",
      "overflow-x-auto",
      "snap-x",
      "snap-mandatory",
      "md:grid",
      "md:grid-cols-3",
      "md:overflow-visible",
    ]) {
      expect(list.classList.contains(name), `row: ${name}`).toBe(true);
    }
    const cards = within(list).getAllByRole("listitem");
    expect(cards).toHaveLength(3);
    for (const card of cards) {
      for (const name of ["w-[82%]", "shrink-0", "snap-start", "md:w-auto"]) {
        expect(card.classList.contains(name), `card: ${name}`).toBe(true);
      }
      // Each card holds its own toggle.
      expect(within(card).getAllByRole("button")).toHaveLength(1);
    }
  });
});
