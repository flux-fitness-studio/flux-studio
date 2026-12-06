// About: the title, intro and photos come from Sanity (getAbout); only the
// photo button's label comes from the dictionary.
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import en from "@/dictionaries/en.json";
import { studio } from "@/lib/site";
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

  // Visit us (FLU-68): fixed text from the dictionary, studio details from
  // src/lib/site.ts.
  describe("Visit us", () => {
    it("shows the Visit us title", () => {
      render(<About dict={en.about} content={content} />);
      screen.getByRole("heading", { level: 2, name: en.about.visitTitle });
    });

    it("shows the address and opening hours headings", () => {
      render(<About dict={en.about} content={content} />);
      screen.getByRole("heading", { level: 3, name: en.about.address });
      screen.getByRole("heading", { level: 3, name: en.about.hours });
    });

    it("shows the street address from site.ts", () => {
      render(<About dict={en.about} content={content} />);
      screen.getByText(studio.address.street, { exact: false });
    });

    it("shows each line of opening hours", () => {
      render(<About dict={en.about} content={content} />);
      for (const line of en.about.hoursLines) screen.getByText(line);
    });

    it("links the phone number so a tap calls it", () => {
      render(<About dict={en.about} content={content} />);
      const phone = screen.getByRole("link", { name: studio.phone });
      expect(phone.getAttribute("href")).toBe("tel:+529541273792");
    });

    it("shows a map with a title, loaded only when scrolled near", () => {
      render(<About dict={en.about} content={content} />);
      const map = screen.getByTitle(en.about.mapTitle);
      expect(map.tagName).toBe("IFRAME");
      expect(map.getAttribute("loading")).toBe("lazy");
    });

    it("links Get directions to the studio on Google Maps", () => {
      render(<About dict={en.about} content={content} />);
      const directions = screen.getByRole("link", {
        name: en.about.directions,
      });
      expect(directions.getAttribute("href")).toBe(studio.googleMapsUrl);
    });

    // The owner confirmed the phone number is also on WhatsApp (12-04).
    it("links Chat with us to the studio's WhatsApp, in a new tab", () => {
      render(<About dict={en.about} content={content} />);
      const chat = screen.getByRole("link", { name: en.about.whatsapp });
      expect(chat.getAttribute("href")).toBe("https://wa.me/529541273792");
      expect(chat.getAttribute("target")).toBe("_blank");
    });
  });
});
