import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { LanguageToggle } from "./LanguageToggle";

// usePathname tells the toggle which page the visitor is on (FLU-106). Tests
// pick the page. null: Next.js hasn't worked out the page yet.
let currentPath: string | null = "/en";
vi.mock("next/navigation", () => ({ usePathname: () => currentPath }));

beforeEach(() => {
  currentPath = "/en";
});

// The two links' addresses, as the page shows them.
function hrefs() {
  return {
    en: screen.getByRole("link", { name: "EN" }).getAttribute("href"),
    es: screen.getByRole("link", { name: "ES" }).getAttribute("href"),
  };
}

describe("LanguageToggle", () => {
  it("shows EN and ES, linking to /en and /es", () => {
    render(<LanguageToggle locale="en" />);
    const en = screen.getByRole("link", { name: "EN" });
    const es = screen.getByRole("link", { name: "ES" });
    expect(en.getAttribute("href")).toBe("/en");
    expect(es.getAttribute("href")).toBe("/es");
  });
  it("keeps EN and ES as they are when a visitor translates the page", () => {
    render(<LanguageToggle locale="en" />);
    for (const name of ["EN", "ES"]) {
      const link = screen.getByRole("link", { name });
      expect(link.closest('[translate="no"]')).not.toBeNull();
    }
  });
  it("marks the current language with aria-current", () => {
    render(<LanguageToggle locale="en" />);
    screen.getByRole("link", { name: "EN", current: "page" });

    render(<LanguageToggle locale="es" />);
    screen.getByRole("link", { name: "ES", current: "page" });
  });

  // FLU-106: switching language keeps the visitor on the same page.
  describe("stays on the same page", () => {
    it("on /en/privacy, ES goes to /es/privacy (and EN stays on /en/privacy)", () => {
      currentPath = "/en/privacy";
      render(<LanguageToggle locale="en" />);
      expect(hrefs()).toEqual({ en: "/en/privacy", es: "/es/privacy" });
    });

    it("on /es/policies, EN goes to /en/policies (and ES stays on /es/policies)", () => {
      currentPath = "/es/policies";
      render(<LanguageToggle locale="es" />);
      expect(hrefs()).toEqual({ en: "/en/policies", es: "/es/policies" });
    });

    // Only the whole first part of the path is the language: "en" inside
    // "english-classes" stays as it is (never "/es/english-classes").
    it("on /en/english-classes, swaps only the language part", () => {
      currentPath = "/en/english-classes";
      render(<LanguageToggle locale="en" />);
      expect(hrefs()).toEqual({
        en: "/en/english-classes",
        es: "/es/english-classes",
      });
    });

    it.each([
      ["/en", "en"],
      ["/es", "es"],
    ] as const)(
      "on the home page (%s), links to /en and /es",
      (path, locale) => {
        currentPath = path;
        render(<LanguageToggle locale={locale} />);
        expect(hrefs()).toEqual({ en: "/en", es: "/es" });
      },
    );

    // "/" (before the proxy sends it to /en), "/en/" with a trailing slash,
    // null, or a language the site doesn't have (/fr/privacy, a "page not
    // found"): plain /en and /es, never "/en/", "/en/null" or "/es/fr/privacy".
    it.each([["/"], ["/en/"], ["/es/"], [null], ["/fr/privacy"]])(
      "when the path is %s, links to /en and /es",
      (path) => {
        currentPath = path;
        render(<LanguageToggle locale="en" />);
        expect(hrefs()).toEqual({ en: "/en", es: "/es" });
      },
    );

    // Still marked and underlined on the other pages, not only the home page.
    it.each([
      ["/en/privacy", "en", "EN", "ES"],
      ["/es/privacy", "es", "ES", "EN"],
      ["/en/policies", "en", "EN", "ES"],
      ["/es/policies", "es", "ES", "EN"],
    ] as const)(
      "on %s, marks and underlines only %s",
      (path, locale, current, other) => {
        currentPath = path;
        render(<LanguageToggle locale={locale} />);
        const marked = screen.getByRole("link", {
          name: current,
          current: "page",
        });
        // Underlined by its aria-current (see linkClasses), 2px thick.
        expect(marked.className).toContain("aria-[current=page]:underline");
        expect(marked.className).toContain("decoration-2");
        expect(
          screen
            .getByRole("link", { name: other })
            .getAttribute("aria-current"),
        ).toBeNull();
      },
    );
  });
});
