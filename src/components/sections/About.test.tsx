// About: the title, intro and photos come from Sanity (getAbout); only the
// photo button's label comes from the dictionary. Visit us used to be here;
// it's now part of the Call to Action (CallToAction.test.tsx).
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

  // Sanity's intro can have blank lines between paragraphs (01-02).
  it("shows each paragraph of the intro as its own <p>, with a gap between them", () => {
    render(
      <About
        dict={en.about}
        content={{
          ...content,
          intro: "TEST ONE.\n\n\nTEST TWO.\n\nTEST THREE.",
        }}
      />,
    );
    const parts = ["TEST ONE.", "TEST TWO.", "TEST THREE."].map((text) =>
      screen.getByText(text),
    );
    for (const part of parts) expect(part.tagName).toBe("P");
    const box = parts[0].parentElement!;
    expect(parts.every((part) => part.parentElement === box)).toBe(true);
    expect(box.className).toContain("gap-4");
    expect(box.className).toContain("md:gap-5");
  });

  it("keeps an intro with no blank lines as one paragraph", () => {
    render(<About dict={en.about} content={content} />);
    const intro = screen.getByText("TEST INTRO");
    expect(intro.tagName).toBe("P");
    expect(intro.parentElement!.querySelectorAll("p")).toHaveLength(1);
  });

  // Section intros are Title + Intro only (decided 12-03).
  it("doesn't show the small 'About us' label", () => {
    render(<About dict={en.about} content={content} />);
    expect(screen.queryByText("About us")).toBeNull();
  });

  it("shows the first photo, with a button to see the next one", () => {
    render(<About dict={en.about} content={content} />);
    expect(screen.getByRole("img").getAttribute("alt")).toBe("FIRST PHOTO");
    screen.getByRole("button", { name: en.about.nextPhoto });
  });

  // Visit us (the map, address, phone and hours) moved to the end of the
  // page, with the Call to Action (01-02). Its tests: CallToAction.test.tsx.
  it("doesn't show Visit us or the map", () => {
    render(<About dict={en.about} content={content} />);
    expect(
      screen.queryByRole("heading", { name: en.about.visitTitle }),
    ).toBeNull();
    expect(screen.queryByTitle(en.about.mapTitle)).toBeNull();
  });
});
