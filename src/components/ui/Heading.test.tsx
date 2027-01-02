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
  // FLU-141: the homepage's long search heading. 40px on phones (the h2
  // size) so it takes four lines and Book a class fits on the first screen;
  // the normal h1 size (72px) on desktop. Still an h1.
  it("keeps the h1 tag but uses 40px on phones and 72px on desktop when size is long", () => {
    render(
      <Heading level={1} size="long">
        Long
      </Heading>,
    );
    const heading = screen.getByRole("heading", { level: 1, name: "Long" });
    expect(heading.className).toContain("text-heading-2");
    expect(heading.className).toContain("md:text-heading-1-lg");
    expect(heading.className).not.toContain(" text-heading-1 ");
  });
  it("renders its text", () => {
    render(<Heading>Classes</Heading>);
    screen.getByRole("heading", { name: "Classes" });
  });
});
