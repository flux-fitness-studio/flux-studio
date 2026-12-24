// Policies page (FLU-73): /en/policies and /es/policies show the studio's policies from
// Sanity (the policiesPage entry, FLU-105) in the page's language: the title,
// the text (Portable Text) and when it was last updated, laid out by TextPage.
// The text comes from Sanity; these tests use fake text (CONTRIBUTING.md).
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { getTextPage } from "@/lib/sanity/textPage";
import { siteUrl, studio } from "@/lib/site";
import PoliciesPage, { generateMetadata } from "./page";

// Fake Sanity entry, in the page's language, so the tests never call the
// real Sanity database (like the landing page's tests).
function fakeEntry(locale: string) {
  const LANG = locale.toUpperCase();
  return {
    title: `TEST ${LANG} TITLE`,
    lastUpdated: "2026-12-17",
    body: [
      {
        _type: "block",
        _key: "h",
        style: "h2",
        markDefs: [],
        children: [
          {
            _type: "span",
            _key: "h1",
            text: `TEST ${LANG} SUBHEADING`,
            marks: [],
          },
        ],
      },
      {
        _type: "block",
        _key: "p",
        style: "normal",
        markDefs: [],
        children: [
          {
            _type: "span",
            _key: "p1",
            text: `TEST ${LANG} PARAGRAPH`,
            marks: [],
          },
        ],
      },
    ],
  };
}
vi.mock("@/lib/sanity/textPage", () => ({ getTextPage: vi.fn() }));

// The fixed text from the dictionary (the search description and the "Last
// updated" label), swapped for fake text.
vi.mock("@/lib/i18n", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/lib/i18n")>();
  return {
    ...original,
    getDictionary: vi.fn(async (locale: string) => {
      const dict = await original.getDictionary(locale);
      if (!dict) return null;
      const LANG = locale.toUpperCase();
      return {
        ...dict,
        policies: {
          description: `TEST ${LANG} DESCRIPTION`,
          lastUpdated: `TEST ${LANG} LAST UPDATED`,
        },
      };
    }),
  };
});

const params = (locale: string) => ({
  params: Promise.resolve({ locale }),
});

// The page is an async Server Component: call it like a function with the
// URL's params (a Promise since Next.js 16), then render what it returns.
async function renderPage(locale: string) {
  return render(await PoliciesPage(params(locale)));
}

// notFound() stops the page with Next.js's 404 error.
const notFoundError = {
  digest: expect.stringContaining("404"),
};

beforeEach(() => {
  vi.mocked(getTextPage).mockReset();
  vi.mocked(getTextPage).mockImplementation(async (_id, locale) =>
    fakeEntry(locale),
  );
});

describe("PoliciesPage", () => {
  it.each(["en", "es"] as const)(
    "asks Sanity for the policiesPage entry in %s",
    async (locale) => {
      await renderPage(locale);
      expect(getTextPage).toHaveBeenCalledWith("policiesPage", locale);
    },
  );

  it.each(["en", "es"] as const)(
    "shows the %s title from Sanity as the h1 (Heading), in a Section below the Header",
    async (locale) => {
      await renderPage(locale);
      const title = screen.getByRole("heading", {
        level: 1,
        name: fakeEntry(locale).title,
      });
      expect(title.classList.contains("font-heading")).toBe(true);
      expect(title.closest("section")?.classList.contains("py-section")).toBe(
        true,
      );
      expect(title.closest("main")?.classList.contains("pt-16")).toBe(true);
    },
  );

  it.each(["en", "es"] as const)(
    "shows the %s text from Sanity (Portable Text), with its subheadings",
    async (locale) => {
      await renderPage(locale);
      const LANG = locale.toUpperCase();
      screen.getByRole("heading", {
        level: 2,
        name: `TEST ${LANG} SUBHEADING`,
      });
      expect(screen.getByText(`TEST ${LANG} PARAGRAPH`).tagName).toBe("P");
    },
  );

  it.each([
    ["en", "TEST EN LAST UPDATED: 17 December 2026"],
    ["es", "TEST ES LAST UPDATED: 17 de diciembre de 2026"],
  ] as const)(
    "shows when the %s text was last updated",
    async (_locale, line) => {
      await renderPage(_locale);
      screen.getByText((_, element) => element?.textContent === line);
    },
  );

  it("is 'not found' for a language the site doesn't have", async () => {
    await expect(renderPage("fr")).rejects.toMatchObject(notFoundError);
    expect(getTextPage).not.toHaveBeenCalled();
  });

  // No entry published in the Studio yet: no empty page.
  it("is 'not found' while the policiesPage entry isn't published", async () => {
    vi.mocked(getTextPage).mockResolvedValue(null);
    await expect(renderPage("en")).rejects.toMatchObject(notFoundError);
  });

  // The browser tab and search results: the title from Sanity with the
  // studio's name, the description from the dictionary, and links between
  // /en/policies and /es/policies (src/lib/seo.ts).
  describe("generateMetadata", () => {
    it.each(["en", "es"] as const)(
      "gives the %s page its title with the studio's name, and its description",
      async (locale) => {
        const metadata = await generateMetadata(params(locale));
        expect(metadata.title).toBe(
          `${fakeEntry(locale).title} | ${studio.name}`,
        );
        expect(metadata.description).toBe(
          `TEST ${locale.toUpperCase()} DESCRIPTION`,
        );
      },
    );

    it.each(["en", "es"] as const)(
      "points the %s page to itself as canonical, and to the page in both languages",
      async (locale) => {
        const metadata = await generateMetadata(params(locale));
        expect(metadata.alternates?.canonical).toBe(
          `${siteUrl}/${locale}/policies`,
        );
        expect(metadata.alternates?.languages).toEqual({
          en: `${siteUrl}/en/policies`,
          es: `${siteUrl}/es/policies`,
          "x-default": `${siteUrl}/en/policies`,
        });
      },
    );

    it("is 'not found' for a language the site doesn't have", async () => {
      await expect(generateMetadata(params("fr"))).rejects.toMatchObject(
        notFoundError,
      );
    });

    it("is 'not found' while the policiesPage entry isn't published", async () => {
      vi.mocked(getTextPage).mockResolvedValue(null);
      await expect(generateMetadata(params("en"))).rejects.toMatchObject(
        notFoundError,
      );
    });
  });
});
