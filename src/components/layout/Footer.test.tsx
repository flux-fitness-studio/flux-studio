// Footer (FLU-40, FLU-72, FLU-79): fixed text from the dictionary, the
// description from Sanity (getFooter). FLU-73: the Privacy link is back in the
// bottom line, in the page's language; the Policies link waits for its page.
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

  it("links to the Fitco schedule and packages, in a new tab", () => {
    render(
      <Footer
        dict={en.footer}
        locale="en"
        year={2026}
        description="TEST BLURB"
      />,
    );

    const bookLink = screen.getByRole("link", { name: en.footer.bookClass });
    expect(bookLink.getAttribute("href")).toBe(fitcoScheduleUrl);
    expect(bookLink.getAttribute("target")).toBe("_blank");
    expect(bookLink.getAttribute("rel")).toBe("noopener noreferrer");

    const packagesLink = screen.getByRole("link", { name: en.footer.packages });
    expect(packagesLink.getAttribute("href")).toBe(fitcoPackagesUrl);
    expect(packagesLink.getAttribute("target")).toBe("_blank");
    expect(packagesLink.getAttribute("rel")).toBe("noopener noreferrer");
  });

  // The ↗ character shows as a thin arrow on desktop but as a big grey emoji
  // on phones (FLU-79). A drawn icon looks the same everywhere.
  it.each(["bookClass", "packages"] as const)(
    "gives the %s link a drawn arrow icon, not the ↗ character",
    (key) => {
      render(
        <Footer
          dict={en.footer}
          locale="en"
          year={2026}
          description="TEST BLURB"
        />,
      );
      const link = screen.getByRole("link", { name: en.footer[key] });
      expect(link.textContent).not.toContain("↗");
      const icon = link.querySelector("svg");
      expect(icon).not.toBeNull();
      // Decoration only: screen readers read just the link's words.
      expect(icon?.getAttribute("aria-hidden")).toBe("true");
    },
  );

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

  // FLU-73: the Privacy page has its text now, so its link comes back, in the
  // page's language. The Policies page is still empty, so no link to it yet
  // (the Footer never links to a blank page).
  describe("policy links (FLU-73)", () => {
    // Fake labels, so a label typed straight into the Footer can't pass.
    const dict = {
      ...es.footer,
      privacy: "TEST PRIVACY",
      terms: "TEST TERMS",
    };

    it.each(["en", "es"] as const)(
      "links Privacy to the %s Privacy page, in the same tab",
      (locale) => {
        render(
          <Footer
            dict={dict}
            locale={locale}
            year={2026}
            description="TEST BLURB"
          />,
        );
        const privacy = screen.getByRole("link", { name: "TEST PRIVACY" });
        expect(privacy.getAttribute("href")).toBe(`/${locale}/privacy`);
        expect(privacy.getAttribute("target")).toBeNull(); // inside the site
      },
    );

    it("puts the Privacy link in the bottom line, with the copyright", () => {
      render(
        <Footer dict={dict} locale="es" year={2026} description="TEST BLURB" />,
      );
      const privacy = screen.getByRole("link", { name: "TEST PRIVACY" });
      const copyright = screen.getByText(`© 2026 ${studio.name}`);
      // Same bottom block (the one with the line above it).
      expect(privacy.closest("div")).toBe(copyright.closest("div"));
    });

    it("doesn't link to the Policies page yet", () => {
      const { container } = render(
        <Footer dict={dict} locale="es" year={2026} description="TEST BLURB" />,
      );
      expect(screen.queryByRole("link", { name: "TEST TERMS" })).toBeNull();
      expect(screen.queryByText("TEST TERMS")).toBeNull();
      expect(container.querySelector('a[href*="/policies"]')).toBeNull();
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
