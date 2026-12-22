// TDD to-do list for Hero. Turn each it.todo into a real test, watch it fail,
// then write the code (see CONTRIBUTING → TDD).
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import en from "@/dictionaries/en.json";
import { Hero } from "./Hero";

// Test photo: the hero image in public/images and its description (alt text).
const image = {
  src: "/images/hero-dumbbell-plank.webp",
  alt: "Two people doing dumbbell planks at Flux Fitness Studio",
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
  it("keeps the motto in Spanish, even when a visitor translates the page", () => {
    render(<Hero dict={en.hero} image={image} />);
    for (const line of en.hero.motto) {
      const span = screen.getByText(line);
      expect(span.getAttribute("lang")).toBe("es");
      expect(span.getAttribute("translate")).toBe("no");
    }
  });
  it("uses the hero heading size", () => {
    render(<Hero dict={en.hero} image={image} />);
    const heading = screen.getByRole("heading", { level: 1 });
    expect(heading.className).toContain("md:text-heading-hero-lg");
  });
  it("is marked as dark, so the chat button turns white over it", () => {
    const { container } = render(<Hero dict={en.hero} image={image} />);
    expect(container.querySelector("section")?.hasAttribute("data-dark")).toBe(
      true,
    );
  });
  // FLU-108: the chat button stays a pill over the Hero and the video.
  it("is marked so the chat button stays a pill over it", () => {
    const { container } = render(<Hero dict={en.hero} image={image} />);
    expect(
      container.querySelector("section")?.hasAttribute("data-chat-pill"),
    ).toBe(true);
  });
  it("has no button of its own (Join Flux is in the Header)", () => {
    render(<Hero dict={en.hero} image={image} />);
    expect(screen.queryByRole("link")).toBeNull();
  });
  it("shows the studio photo with alt text", () => {
    render(<Hero dict={en.hero} image={image} />);
    screen.getByRole("img", { name: image.alt });
  });
  it("loads the photo before other things on the page", () => {
    render(<Hero dict={en.hero} image={image} />);
    const photo = screen.getByRole("img", { name: image.alt });
    expect(photo.getAttribute("fetchpriority")).toBe("high");
  });
  it("is black, not gray, while the photo loads", () => {
    const { container } = render(<Hero dict={en.hero} image={image} />);
    const section = container.querySelector("section");
    expect(section?.className).toContain("bg-brand-black");
  });
  it("covers the whole phone screen, even behind the browser's bottom bar", () => {
    const { container } = render(<Hero dict={en.hero} image={image} />);
    const section = container.querySelector("section");
    expect(section?.className).toContain("min-h-[calc(100lvh+120px)]");
    expect(section?.className).toContain("md:min-h-lvh");
  });
});
