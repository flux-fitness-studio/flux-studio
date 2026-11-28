// TDD to-do list for Hero. Turn each it.todo into a real test, watch it fail,
// then write the code (see CONTRIBUTING → TDD).
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import en from "@/dictionaries/en.json";
import { fitcoScheduleUrl } from "@/lib/site";
import { Hero } from "./Hero";

// Test photo: the hero image in public/images and its description (alt text).
const image = {
  src: "/images/hero-bike-class.jpg",
  alt: "A cycling class at Flux Studio",
};

describe("Hero", () => {
  it("shows the motto as the page's main heading (h1)", () => {
    render(<Hero dict={en.hero} image={image} />);
    screen.getByRole("heading", { level: 1, name: en.hero.motto });
  });
  it("shows the tagline", () => {
    render(<Hero dict={en.hero} image={image} />);
    screen.getByText(en.hero.tagline);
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
