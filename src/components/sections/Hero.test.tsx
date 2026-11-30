// TDD to-do list for Hero. Turn each it.todo into a real test, watch it fail,
// then write the code (see CONTRIBUTING → TDD).
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import en from "@/dictionaries/en.json";
import { fitcoScheduleUrl } from "@/lib/site";
import { Hero } from "./Hero";

// Test photo: the hero image in public/images and its description (alt text).
const image = {
  src: "/images/hero-dumbbell-plank.webp",
  alt: "Two people doing dumbbell planks at Flux Studio",
};

describe("Hero", () => {
  it("shows the motto as the page's main heading (h1)", () => {
    render(<Hero dict={en.hero} image={image} />);
    screen.getByRole("heading", { level: 1, name: en.hero.motto.join(" ") });
  });
  it("shows the motto on two lines, the second one sand", () => {
    render(<Hero dict={en.hero} image={image} />);
    const line1 = screen.getByText(en.hero.motto[0]);
    const line2 = screen.getByText(en.hero.motto[1]);
    expect(line1.className).toContain("block");
    expect(line2.className).toContain("block");
    expect(line2.className).toContain("text-brand-sand");
  });
  it("uses the hero heading size and the large button", () => {
    render(<Hero dict={en.hero} image={image} />);
    const heading = screen.getByRole("heading", { level: 1 });
    expect(heading.className).toContain("md:text-heading-hero-lg");
    const link = screen.getByRole("link", { name: en.hero.cta });
    expect(link.className).toContain("md:min-h-16");
  });
  it("has a Book a class button linking to the Fitco schedule", () => {
    render(<Hero dict={en.hero} image={image} />);
    const link = screen.getByRole("link", { name: en.hero.cta });
    expect(link.getAttribute("href")).toBe(fitcoScheduleUrl);
  });
  it("shows the studio photo with alt text", () => {
    render(<Hero dict={en.hero} image={image} />);
    screen.getByRole("img", { name: image.alt });
  });
});
