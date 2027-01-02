// TDD to-do list for Heading. Turn each it.todo into a real test, watch it fail,
// then write the code (see CONTRIBUTING → TDD).
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { Heading } from "./Heading";

describe("Heading", () => {
  it("renders an h2 by default", () => {
    render(<Heading>Classes</Heading>);
    screen.getByRole("heading", { level: 2 });
  });
  it("renders h1 or h3 when given level 1 or 3", () => {
    render(<Heading level={1}>Flux Fitness</Heading>);
    screen.getByRole("heading", { level: 1 });

    render(<Heading level={3}>Yoga</Heading>);
    screen.getByRole("heading", { level: 3 });
  });
  it("uses the hero size only when asked", () => {
    render(<Heading level={1}>Normal</Heading>);
    render(
      <Heading level={1} size="hero">
        Big
      </Heading>,
    );
    const normal = screen.getByRole("heading", { name: "Normal" });
    const big = screen.getByRole("heading", { name: "Big" });
    expect(normal.className).not.toContain("md:text-heading-hero-lg");
    expect(big.className).toContain("md:text-heading-hero-lg");
  });
  // Subheadings inside a text page (Privacy, Policies): still an h2 for screen
  // readers, but at the h3 size so they don't compete with the page title.
  it("keeps the h2 tag but uses the h3 size when size is small", () => {
    render(<Heading size="small">Who we are</Heading>);
    const heading = screen.getByRole("heading", {
      level: 2,
      name: "Who we are",
    });
    expect(heading.className).toContain("text-heading-3");
    expect(heading.className).toContain("md:text-heading-3-lg");
    expect(heading.className).not.toContain("text-heading-2");
  });
  // Card titles (the Pricing page's packs, 01-02): the h3 size at every
  // width, 24px, the same on a phone and a desktop.
  it("uses the 24px h3 size at every width when size is card", () => {
    render(
      <Heading level={2} size="card">
        TEST PACK
      </Heading>,
    );
    const heading = screen.getByRole("heading", {
      level: 2,
      name: "TEST PACK",
    });
    expect(heading.className).toContain("text-heading-3");
    expect(heading.className).not.toContain("md:text-heading");
  });
  it("renders its text", () => {
    render(<Heading>Classes</Heading>);
    screen.getByRole("heading", { name: "Classes" });
  });
});
