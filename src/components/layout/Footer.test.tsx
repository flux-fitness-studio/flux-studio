// TDD to-do list for Footer (FLU-40). Turn each it.todo into a real test,
// watch it fail, then write the code (see CONTRIBUTING → TDD).
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import en from "@/dictionaries/en.json";
import { Footer } from "./Footer";
import { fitcoPackagesUrl, fitcoScheduleUrl } from "@/lib/site";

describe("Footer", () => {
  it("shows the motto in Spanish on both versions (lang and translate)", () => {
    // 1. Draw the Footer on the pretend page, giving it English text, the motto, "en" and a year
    render(
      <Footer dict={en.footer} motto={en.hero.motto} locale="en" year={2026} />,
    );
    // 2. Find the motto on the page, written as one line: "Échale Mami Dale Papi"
    const motto = screen.getByText(en.hero.motto.join(" "));
    // 3. Check the motto is marked as Spanish (lang = "es")
    // 4. Check the motto is marked "don't translate" (translate = "no")
    expect(motto.getAttribute("lang")).toBe("es");
    expect(motto.getAttribute("translate")).toBe("no");
  });
  it("links to the Fitco schedule and packages, in a new tab", () => {
    // 1. Draw the Footer on the pretend page (same props as test 1)
    render(
      <Footer dict={en.footer} motto={en.hero.motto} locale="en" year={2026} />,
    );

    // 2. Find the "Book a class" link
    const bookLink = screen.getByRole("link", { name: en.footer.bookClass });
    // 3. Check it goes to the Fitco schedule
    expect(bookLink.getAttribute("href")).toBe(fitcoScheduleUrl);
    // 4–5. Check it opens safely in a new tab
    expect(bookLink.getAttribute("target")).toBe("_blank");
    expect(bookLink.getAttribute("rel")).toBe("noopener noreferrer");

    // 6. Find the "Packages" link
    const packagesLink = screen.getByRole("link", { name: en.footer.packages });
    // 7. Check it goes to the Fitco packages page
    expect(packagesLink.getAttribute("href")).toBe(fitcoPackagesUrl);
    // 8–9. Check it opens safely in a new tab
    expect(packagesLink.getAttribute("target")).toBe("_blank");
    expect(packagesLink.getAttribute("rel")).toBe("noopener noreferrer");
  });
  it.todo("links to Instagram, with a label for screen readers");
  it.todo("links to the policies and privacy pages in the current language");
  it.todo("shows the copyright line with the year it's given");
});
