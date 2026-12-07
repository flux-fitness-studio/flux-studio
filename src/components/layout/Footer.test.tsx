// TDD to-do list for Footer (FLU-40). Turn each it.todo into a real test,
// watch it fail, then write the code (see CONTRIBUTING → TDD).
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import en from "@/dictionaries/en.json";
import es from "@/dictionaries/es.json";
import { fitcoPackagesUrl, fitcoScheduleUrl, studio } from "@/lib/site";
import { Footer } from "./Footer";

describe("Footer", () => {
  it("shows the studio description in the page's language", () => {
    render(
      <Footer dict={es.footer} motto={es.hero.motto} locale="es" year={2026} />,
    );
    screen.getByText(es.footer.description);
  });

  it("shows the motto in Spanish on both versions (lang and translate)", () => {
    render(
      <Footer dict={en.footer} motto={en.hero.motto} locale="en" year={2026} />,
    );
    const motto = screen.getByText(en.hero.motto.join(" "));
    expect(motto.getAttribute("lang")).toBe("es");
    expect(motto.getAttribute("translate")).toBe("no");
  });

  it("links to the Fitco schedule and packages, in a new tab", () => {
    render(
      <Footer dict={en.footer} motto={en.hero.motto} locale="en" year={2026} />,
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

  it("links to Instagram, with a label for screen readers", () => {
    render(
      <Footer dict={en.footer} motto={en.hero.motto} locale="en" year={2026} />,
    );
    const instagram = screen.getByRole("link", { name: en.footer.instagram });
    expect(instagram.getAttribute("href")).toBe(studio.instagramUrl);
    expect(instagram.getAttribute("target")).toBe("_blank");
    expect(instagram.getAttribute("rel")).toBe("noopener noreferrer");
  });

  it("links to the policies and privacy pages in the current language", () => {
    render(
      <Footer dict={en.footer} motto={en.hero.motto} locale="es" year={2026} />,
    );
    const policies = screen.getByRole("link", { name: en.footer.terms });
    const privacy = screen.getByRole("link", { name: en.footer.privacy });
    expect(policies.getAttribute("href")).toBe("/es/policies");
    expect(privacy.getAttribute("href")).toBe("/es/privacy");
  });

  it("shows the copyright line with the year it's given", () => {
    render(
      <Footer dict={en.footer} motto={en.hero.motto} locale="en" year={2030} />,
    );
    screen.getByText(`© 2030 ${studio.name}`);
  });
});
