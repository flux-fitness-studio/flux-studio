// About: the title, intro and photos come from Sanity (getAbout); only the
// photo button's label comes from the dictionary. Visit us gets the phone,
// address and hours from Sanity too (getStudioDetails).
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import en from "@/dictionaries/en.json";
import { studio } from "@/lib/site";
import { About } from "./About";

const details = {
  phone: "+52 111 222 3333",
  address: {
    street: "TEST STREET 1",
    city: "TEST CITY",
    region: "TEST STATE",
    postalCode: "12345",
  },
  hoursLines: ["TEST HOURS LINE 1", "TEST HOURS LINE 2"],
  hours: [],
};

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
    render(<About dict={en.about} content={content} details={details} />);
    screen.getByRole("heading", { level: 2, name: "TEST TITLE" });
  });

  it("shows the intro", () => {
    render(<About dict={en.about} content={content} details={details} />);
    screen.getByText("TEST INTRO");
  });

  // Section intros are Title + Intro only (decided 12-03).
  it("doesn't show the small 'About us' label", () => {
    render(<About dict={en.about} content={content} details={details} />);
    expect(screen.queryByText(en.about.label)).toBeNull();
  });

  it("shows the first photo, with a button to see the next one", () => {
    render(<About dict={en.about} content={content} details={details} />);
    expect(screen.getByRole("img").getAttribute("alt")).toBe("FIRST PHOTO");
    screen.getByRole("button", { name: en.about.nextPhoto });
  });

  // Visit us (FLU-68): fixed text from the dictionary, the phone, address and
  // hours from Sanity, the map and Maps link from src/lib/site.ts.
  describe("Visit us", () => {
    it("shows the Visit us title", () => {
      render(<About dict={en.about} content={content} details={details} />);
      screen.getByRole("heading", { level: 2, name: en.about.visitTitle });
    });

    it("shows the address and opening hours headings", () => {
      render(<About dict={en.about} content={content} details={details} />);
      screen.getByRole("heading", { level: 3, name: en.about.address });
      screen.getByRole("heading", { level: 3, name: en.about.hours });
    });

    it("shows the street, then the city, state and postal code", () => {
      render(<About dict={en.about} content={content} details={details} />);
      screen.getByText("TEST STREET 1", { exact: false });
      screen.getByText("TEST CITY, TEST STATE 12345", { exact: false });
    });

    it("shows each line of opening hours", () => {
      render(<About dict={en.about} content={content} details={details} />);
      for (const line of details.hoursLines) screen.getByText(line);
    });

    it("links the phone number so a tap calls it", () => {
      render(<About dict={en.about} content={content} details={details} />);
      const phone = screen.getByRole("link", { name: details.phone });
      expect(phone.getAttribute("href")).toBe("tel:+521112223333");
    });

    it("shows a map with a title, loaded only when scrolled near", () => {
      render(<About dict={en.about} content={content} details={details} />);
      const map = screen.getByTitle(en.about.mapTitle);
      expect(map.tagName).toBe("IFRAME");
      expect(map.getAttribute("loading")).toBe("lazy");
    });

    it("links Get directions to the studio on Google Maps", () => {
      render(<About dict={en.about} content={content} details={details} />);
      const directions = screen.getByRole("link", {
        name: en.about.directions,
      });
      expect(directions.getAttribute("href")).toBe(studio.googleMapsUrl);
    });

    // The owner confirmed the phone number is also on WhatsApp (12-04).
    it("links Chat with us to the studio's WhatsApp, in a new tab", () => {
      render(<About dict={en.about} content={content} details={details} />);
      const chat = screen.getByRole("link", { name: en.about.whatsapp });
      expect(chat.getAttribute("href")).toBe("https://wa.me/521112223333");
      expect(chat.getAttribute("target")).toBe("_blank");
    });

    // No Studio details entry published yet (null): no half-empty Visit us.
    it("is left out when the studio details aren't published", () => {
      render(<About dict={en.about} content={content} details={null} />);
      expect(
        screen.queryByRole("heading", { name: en.about.visitTitle }),
      ).toBeNull();
      expect(screen.queryByTitle(en.about.mapTitle)).toBeNull();
      // About us still shows.
      screen.getByRole("heading", { name: "TEST TITLE" });
    });
  });
});
