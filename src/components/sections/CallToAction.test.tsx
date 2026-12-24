// Unit tests for CallToAction: the closing band with a studio photo, View
// schedule and See prices (FLU-109). Fake text, so a label typed straight into
// the component can't pass (CONTRIBUTING.md, "Text"). jsdom doesn't do CSS, so
// layout is checked by class names.
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import en from "@/dictionaries/en.json";
import { CallToAction } from "./CallToAction";
import { fitcoPackagesUrl, fitcoScheduleUrl } from "@/lib/site";

const dict = {
  ...en.callToAction,
  title: "TEST TITLE",
  schedule: "TEST SCHEDULE",
  cta: "TEST PRICES",
  photoAlt: "TEST PHOTO",
};

describe("CallToAction", () => {
  // Phones: a card-title size, since a 64px heading was far too big for one
  // sentence (12-03). Desktop: 40px, so it holds its own next to the photo, but
  // not the 64px section-title size.
  it("shows the line at a card-title size on phones and 40px on desktop", () => {
    render(<CallToAction dict={dict} />);
    const classes = screen.getByText("TEST TITLE").classList;
    expect(classes.contains("text-heading-3")).toBe(true);
    expect(classes.contains("md:text-heading-2")).toBe(true);
    expect(classes.contains("md:text-heading-2-lg")).toBe(false);
  });

  it.each([
    ["View schedule", "TEST SCHEDULE", fitcoScheduleUrl],
    ["See prices", "TEST PRICES", fitcoPackagesUrl],
  ])("has a %s button to its Fitco page, in a new tab", (_name, label, url) => {
    render(<CallToAction dict={dict} />);
    const button = screen.getByRole("link", { name: label });
    expect(button.getAttribute("href")).toBe(url);
    expect(button.getAttribute("target")).toBe("_blank");
  });

  it("makes View schedule the main (filled) button and See prices outlined", () => {
    render(<CallToAction dict={dict} />);
    const schedule = screen.getByRole("link", { name: "TEST SCHEDULE" });
    const prices = screen.getByRole("link", { name: "TEST PRICES" });
    expect(schedule.classList.contains("bg-brand-black")).toBe(true);
    expect(prices.classList.contains("border-2")).toBe(true);
    expect(prices.classList.contains("bg-brand-black")).toBe(false);
  });

  it("puts the buttons one above the other on phones and in a row on desktop", () => {
    render(<CallToAction dict={dict} />);
    const row = screen.getByRole("link", { name: "TEST SCHEDULE" })
      .parentElement as HTMLElement;
    for (const name of ["grid", "w-full", "md:flex", "md:w-auto"]) {
      expect(row.classList.contains(name), `missing class ${name}`).toBe(true);
    }
  });

  // The photo is on every screen (12-21): above the line on phones, on the
  // right on desktop. The text comes first in the code, so screen readers read
  // the line before the photo.
  it("shows the studio photo above the text on phones and after it on desktop", () => {
    render(<CallToAction dict={dict} />);
    const photo = screen.getByRole("img", { name: "TEST PHOTO" });
    const box = photo.parentElement as HTMLElement;
    expect(box.classList.contains("hidden")).toBe(false);
    expect(box.classList.contains("order-first")).toBe(true);
    expect(box.classList.contains("md:order-none")).toBe(true);
    expect(screen.getByText("TEST TITLE").compareDocumentPosition(photo)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
  });

  // Desktop: inside the same 1200px column and 40px margins as every other
  // section, so the photo doesn't run to the edge of very wide screens (12-21).
  // Phones: no margins, so the photo goes across the whole screen.
  it("keeps the band inside the page's 1200px column on desktop", () => {
    const { container } = render(<CallToAction dict={dict} />);
    const section = container.querySelector("section") as HTMLElement;
    const column = section.firstElementChild as HTMLElement;
    expect(section.classList.contains("md:px-gutter-lg")).toBe(true);
    expect(section.classList.contains("px-gutter")).toBe(false);
    for (const name of ["md:max-w-content", "md:mx-auto"]) {
      expect(column.classList.contains(name), `missing class ${name}`).toBe(
        true,
      );
    }
  });

  // Desktop: white space under the band, so the photo stops before the
  // Footer instead of running into it (FLU-112). 48px: 96px looked like too
  // much (12-24). Phones keep no bottom padding: the text is last there and
  // already has its own.
  it("leaves white space between the photo and the Footer on desktop", () => {
    const { container } = render(<CallToAction dict={dict} />);
    const section = container.querySelector("section") as HTMLElement;
    expect(section.classList.contains("md:pb-section")).toBe(true);
    expect(section.classList.contains("md:pb-section-lg")).toBe(false);
    expect(section.classList.contains("pb-section")).toBe(false);
  });

  // At 768px two buttons don't fit side by side in half the screen, and their
  // text wrapped onto two lines. flex-wrap moves See prices underneath instead.
  it("lets See prices move under View schedule on desktop when they don't fit", () => {
    render(<CallToAction dict={dict} />);
    const row = screen.getByRole("link", { name: "TEST SCHEDULE" })
      .parentElement as HTMLElement;
    expect(row.classList.contains("md:flex-wrap")).toBe(true);
  });

  // At 768px the text column is taller than a 4:3 photo, which left a white
  // gap under the photo. A spacer keeps 4:3 as the smallest shape, and the
  // photo can grow taller to fill the band. aspect-[4/3] would stop it growing.
  it("keeps the photo at least 4:3, but lets it grow to fill the band", () => {
    render(<CallToAction dict={dict} />);
    const box = screen.getByRole("img", { name: "TEST PHOTO" })
      .parentElement as HTMLElement;
    expect(box.classList.contains("aspect-[4/3]")).toBe(false);
    expect(box.querySelector(".pt-\\[75\\%\\]")).not.toBeNull();
  });

  // Desktop: a square box (padding 100% of the width). The photo is a tall
  // 2:3 shot: a wide 4:3 box showed only a strip of it, slicing through her
  // legs, and a 4:5 box was taller than needed (12-24). A square still fits
  // her whole body, with a little off the top and bottom.
  it("shows the photo as a square on desktop", () => {
    render(<CallToAction dict={dict} />);
    const box = screen.getByRole("img", { name: "TEST PHOTO" })
      .parentElement as HTMLElement;
    expect(box.querySelector(".md\\:pt-\\[100\\%\\]")).not.toBeNull();
  });

  // Her head near the top of the photo, not a strip of mirror above her
  // (12-24): 60% down on phones (the wide 4:3 box), 70% on desktop (the
  // square), so her whole body fits from head to mat.
  it("crops the photo so her head is near the top", () => {
    render(<CallToAction dict={dict} />);
    const classes = screen.getByRole("img", { name: "TEST PHOTO" }).classList;
    expect(classes.contains("object-[center_60%]")).toBe(true);
    expect(classes.contains("md:object-[center_70%]")).toBe(true);
  });

  it("is white, so sand stays for the Footer", () => {
    const { container } = render(<CallToAction dict={dict} />);
    const section = container.querySelector("section");
    expect(section?.className).toContain("bg-brand-white");
    expect(section?.className).not.toContain("bg-brand-sand");
  });
});
