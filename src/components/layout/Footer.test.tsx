// Footer (FLU-40, FLU-72, FLU-79): fixed text from the dictionary, the
// description from Sanity (getFooter). FLU-73: the Policies and Privacy
// links are back in the bottom line, in the page's language.
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import en from "@/dictionaries/en.json";
import es from "@/dictionaries/es.json";
import { fitcoPackagesUrl, fitcoScheduleUrl, studio } from "@/lib/site";
import { Footer } from "./Footer";

describe("Footer", () => {
  // The description comes from Sanity (getFooter), already in the page's
  // language.
  it("shows the description it's given", () => {
    render(
      <Footer
        dict={es.footer}
        locale="es"
        year={2026}
        description="TEST BLURB"
      />,
    );
    screen.getByText("TEST BLURB");
  });

  // No Footer entry published yet (null): the logo, with no empty paragraph.
  it("shows the logo but no description when there isn't one", () => {
    render(
      <Footer dict={es.footer} locale="es" year={2026} description={null} />,
    );
    const logo = screen.getByAltText("Flux Fitness Studio");
    // The description sits right under the logo, in the same block.
    expect(logo.parentElement?.querySelector("p")).toBeNull();
  });

  // Our own Schedule and Pricing pages (FLU-142/144), in the same tab: Fitco
  // only opens from there, for the booking or purchase itself.
  it.each([
    ["en", "schedule", "/en/schedule"],
    ["en", "pricing", "/en/pricing"],
    ["es", "schedule", "/es/schedule"],
    ["es", "pricing", "/es/pricing"],
  ] as const)(
    "links the %s %s label to our own page, in the same tab",
    (locale, key, url) => {
      const dict = { en, es }[locale].footer;
      render(
        <Footer
          dict={dict}
          locale={locale}
          year={2026}
          description="TEST BLURB"
        />,
      );
      const link = screen.getByRole("link", { name: dict[key] });
      expect(link.getAttribute("href")).toBe(url);
      expect(link.getAttribute("target")).toBeNull();
      // No ↗ arrow: that marks links to other websites.
      expect(link.querySelector("svg")).toBeNull();
    },
  );

  it("says Schedule and Prices, like the Header", () => {
    expect([en.footer.schedule, en.footer.pricing]).toEqual([
      en.header.schedule,
      en.header.prices,
    ]);
    expect([es.footer.schedule, es.footer.pricing]).toEqual([
      es.header.schedule,
      es.header.prices,
    ]);
  });

  it("sends no link to Fitco", () => {
    render(
      <Footer
        dict={en.footer}
        locale="en"
        year={2026}
        description="TEST BLURB"
      />,
    );
    for (const link of screen.getAllByRole("link")) {
      expect(link.getAttribute("href")).not.toBe(fitcoScheduleUrl);
      expect(link.getAttribute("href")).not.toBe(fitcoPackagesUrl);
    }
  });

  it("links to Instagram, with a label for screen readers", () => {
    render(
      <Footer
        dict={en.footer}
        locale="en"
        year={2026}
        description="TEST BLURB"
      />,
    );
    const instagram = screen.getByRole("link", { name: en.footer.instagram });
    expect(instagram.getAttribute("href")).toBe(studio.instagramUrl);
    expect(instagram.getAttribute("target")).toBe("_blank");
    expect(instagram.getAttribute("rel")).toBe("noopener noreferrer");
  });

  // FLU-73: both policy pages have their text (Sanity, FLU-105), so both
  // links are back in the bottom line, in the page's language.
  describe("policy links (FLU-73)", () => {
    // Fake labels, so a label typed straight into the Footer can't pass.
    const dict = {
      ...es.footer,
      privacy: "TEST PRIVACY",
      terms: "TEST TERMS",
    };

    it.each([
      ["TEST TERMS", "policies", "en"],
      ["TEST TERMS", "policies", "es"],
      ["TEST PRIVACY", "privacy", "en"],
      ["TEST PRIVACY", "privacy", "es"],
    ] as const)(
      "links %s to /%s in %s, in the same tab",
      (label, page, locale) => {
        render(
          <Footer
            dict={dict}
            locale={locale}
            year={2026}
            description="TEST BLURB"
          />,
        );
        const link = screen.getByRole("link", { name: label });
        expect(link.getAttribute("href")).toBe(`/${locale}/${page}`);
        expect(link.getAttribute("target")).toBeNull(); // inside the site
      },
    );

    it("puts both links in the bottom line, with the copyright", () => {
      render(
        <Footer dict={dict} locale="es" year={2026} description="TEST BLURB" />,
      );
      const copyright = screen.getByText(`© 2026 ${studio.name}`);
      // Same bottom block (the one with the line above it).
      for (const name of ["TEST TERMS", "TEST PRIVACY"]) {
        const link = screen.getByRole("link", { name });
        expect(link.closest("div"), name).toBe(copyright.closest("div"));
      }
    });
  });

  it("shows the copyright line with the year it's given", () => {
    render(
      <Footer
        dict={en.footer}
        locale="en"
        year={2030}
        description="TEST BLURB"
      />,
    );
    screen.getByText(`© 2030 ${studio.name}`);
  });
});
