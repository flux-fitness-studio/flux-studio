// About: the title, intro and photos come from Sanity (getAbout); only the
// photo button's label comes from the dictionary.
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import en from "@/dictionaries/en.json";
import { About } from "./About";

const content = {
  title: "TEST TITLE",
  intro: "TEST INTRO",
  photos: [
    { src: "https://cdn.sanity.io/images/p/d/first.jpg", alt: "FIRST PHOTO" },
    { src: "https://cdn.sanity.io/images/p/d/second.jpg", alt: "SECOND PHOTO" },
  ],
};

describe("About", () => {
  it("shows the title from Sanity as the section heading", () => {
    render(<About dict={en.about} content={content} />);
    screen.getByRole("heading", { level: 2, name: "TEST TITLE" });
  });

  it("shows the intro", () => {
    render(<About dict={en.about} content={content} />);
    screen.getByText("TEST INTRO");
  });

  // Section intros are Title + Intro only (decided 12-03).
  it("doesn't show the small 'About us' label", () => {
    render(<About dict={en.about} content={content} />);
    expect(screen.queryByText(en.about.label)).toBeNull();
  });

  it("shows the first photo, with a button to see the next one", () => {
    render(<About dict={en.about} content={content} />);
    expect(screen.getByRole("img").getAttribute("alt")).toBe("FIRST PHOTO");
    screen.getByRole("button", { name: en.about.nextPhoto });
  });

  // Visit us (FLU-68).
  it.todo("shows the address and opening hours headings");
});
