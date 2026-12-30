// Classes page (FLU-118): /en/classes and /es/classes. Top to bottom:
// 1. the page's h1 and intro (Sanity, the classesPage entry, FLU-119)
// 2. "Choose your class": a card per class that opens (ClassPicker)
// 3. a section per class, photos alternating (ClassDetails)
// 4. "Which class is right for you?" (an h3): a row per class and a class
//    pack row with See prices (ClassMatch, dictionary)
// 5. the "Visiting Puerto Escondido? Drop-ins welcome." banner, the same
//    CallToAction as the Home page
// Headings (Kanami's sticky note): one h1 for the page title, an h2 per
// class section, an h3 for "Which class is right for you?".
// Sanity content and the dictionary are faked (CONTRIBUTING.md).
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import {
  getClassesPage,
  type ClassDetail,
  type ClassesPageContent,
} from "@/lib/sanity/classesPage";
import { fitcoPackagesUrl, siteUrl, studio } from "@/lib/site";
import ClassesPage, { generateMetadata } from "./page";

vi.mock("@/lib/sanity/classesPage", () => ({ getClassesPage: vi.fn() }));

function fakeClass(
  name: string,
  n: number,
  LANG: string,
  durationMinutes?: number,
): ClassDetail {
  return {
    name,
    category: `TEST ${LANG} CATEGORY ${n}`,
    durationMinutes,
    cardText: `TEST ${LANG} CARD TEXT ${n}`,
    description: `TEST ${LANG} DESCRIPTION ${n}`,
    whoFor: `TEST ${LANG} WHO FOR ${n}`,
    cardPhoto: {
      src: `https://cdn.sanity.io/images/p/d/card-${n}.jpg`,
      alt: `TEST ${LANG} CARD PHOTO ${n}`,
    },
    sectionPhoto: {
      src: `https://cdn.sanity.io/images/p/d/section-${n}.jpg`,
      alt: `TEST ${LANG} SECTION PHOTO ${n}`,
    },
  };
}

// Fake Sanity content, in the page's language.
function fakeContent(locale: string): ClassesPageContent {
  const LANG = locale.toUpperCase();
  return {
    title: `TEST ${LANG} TITLE`,
    intro: `TEST ${LANG} INTRO`,
    classes: [
      fakeClass("Bike & Beats", 1, LANG, 45),
      fakeClass("Strength & Tempo", 2, LANG, 50),
      fakeClass("Sculpt & Pulse", 3, LANG),
    ],
    shareImage: {
      src: "https://cdn.sanity.io/images/p/d/share-1.jpg",
      alt: `TEST ${LANG} SECTION PHOTO 1`,
    },
  };
}

// The fixed text from the dictionary, swapped for fake text.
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
        classesPage: {
          description: `TEST ${LANG} DESCRIPTION`,
          choose: `TEST ${LANG} CHOOSE`,
          seeMore: `TEST ${LANG} SEE MORE`,
          whoFor: `TEST ${LANG} WHO FOR LABEL`,
          book: `TEST ${LANG} BOOK`,
          minutes: `TEST ${LANG} MIN`,
          match: {
            title: `TEST ${LANG} WHICH CLASS`,
            rows: [
              { goal: `TEST ${LANG} GOAL 1`, name: "Bike & Beats" },
              { goal: `TEST ${LANG} GOAL 2`, name: "Strength & Tempo" },
              { goal: `TEST ${LANG} GOAL 3`, name: "Sculpt & Pulse" },
            ],
            pack: {
              text: `TEST ${LANG} PACK TEXT`,
              link: `TEST ${LANG} SEE PRICES`,
            },
          },
        },
        callToAction: {
          title: `TEST ${LANG} DROP IN`,
          schedule: `TEST ${LANG} SCHEDULE`,
          cta: `TEST ${LANG} PRICES`,
          photoAlt: `TEST ${LANG} CTA PHOTO`,
        },
      };
    }),
  };
});

const params = (locale: string) => ({
  params: Promise.resolve({ locale }),
});

// An async Server Component: call it with the URL's params, then render it.
async function renderPage(locale: string) {
  return render(await ClassesPage(params(locale)));
}

// notFound() stops the page with Next.js's 404 error.
const notFoundError = { digest: expect.stringContaining("404") };

// Is a before b in the page?
function isBefore(a: Element, b: Element) {
  return Boolean(
    a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING,
  );
}

beforeEach(() => {
  vi.mocked(getClassesPage).mockReset();
  vi.mocked(getClassesPage).mockImplementation(async (locale) =>
    fakeContent(locale),
  );
});

describe("ClassesPage", () => {
  it.each(["en", "es"] as const)(
    "asks Sanity for the Classes page in %s",
    async (locale) => {
      await renderPage(locale);
      expect(getClassesPage).toHaveBeenCalledWith(locale);
    },
  );

  it.each(["en", "es"] as const)(
    "shows the %s title from Sanity as the h1, and the intro, below the Header",
    async (locale) => {
      await renderPage(locale);
      const LANG = locale.toUpperCase();
      const title = screen.getByRole("heading", {
        level: 1,
        name: `TEST ${LANG} TITLE`,
      });
      expect(title.classList.contains("font-heading")).toBe(true);
      // Only one h1 on the page.
      expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
      screen.getByText(`TEST ${LANG} INTRO`);
      // The fixed Header's height, so the title never sits under it.
      const main = title.closest("main")!;
      expect(main.classList.contains("pt-16")).toBe(true);
      expect(main.classList.contains("md:pt-20")).toBe(true);
    },
  );

  it.each(["en", "es"] as const)(
    "shows 'Choose your class' with a card per class, in %s",
    async (locale) => {
      await renderPage(locale);
      const LANG = locale.toUpperCase();
      screen.getByRole("heading", { level: 2, name: `TEST ${LANG} CHOOSE` });
      const cards = screen
        .getAllByRole("button")
        .filter((button) => button.hasAttribute("aria-expanded"));
      expect(cards).toHaveLength(3);
      screen.getByRole("img", { name: `TEST ${LANG} CARD PHOTO 1` });
    },
  );

  it("shows a section per class with its id, details and Book button", async () => {
    await renderPage("en");
    for (const [slug, name] of [
      ["bike-and-beats", "Bike & Beats"],
      ["strength-and-tempo", "Strength & Tempo"],
      ["sculpt-and-pulse", "Sculpt & Pulse"],
    ]) {
      const section = document.getElementById(slug);
      // The id sits on the wrapper around the class's <section>.
      expect(section?.querySelector("section"), slug).not.toBeNull();
      // An h2 per class section.
      expect(section!.querySelector("h2")?.textContent).toBe(name);
    }
    const first = document.getElementById("bike-and-beats")!;
    expect(first.textContent).toContain("TEST EN DESCRIPTION 1");
    expect(first.textContent).toContain("TEST EN WHO FOR LABEL");
    expect(first.textContent).toContain("TEST EN WHO FOR 1");
    expect(first.textContent).toContain("45 TEST EN MIN");
    // No length in Sanity: no "min" at all.
    expect(
      document.getElementById("sculpt-and-pulse")!.textContent,
    ).not.toContain("TEST EN MIN");
    screen.getByRole("link", { name: "TEST EN BOOK Bike & Beats" });
  });

  it("shows 'Which class is right for you?' (an h3) with its 4 rows from the dictionary", async () => {
    await renderPage("es");
    screen.getByRole("heading", { level: 3, name: "TEST ES WHICH CLASS" });
    for (const n of [1, 2, 3]) screen.getByText(`TEST ES GOAL ${n}`);
    screen.getByText("TEST ES PACK TEXT");
    const seePrices = screen.getByRole("link", { name: "TEST ES SEE PRICES" });
    expect(seePrices.getAttribute("href")).toBe(fitcoPackagesUrl);
    expect(seePrices.getAttribute("target")).toBe("_blank");
  });

  // A row only links to a class section that's on the page: a class left out
  // of Sanity's list (or incomplete there) loses its row too.
  it("leaves out a 'Which class' row whose class has no section on the page", async () => {
    vi.mocked(getClassesPage).mockImplementation(async (locale) => {
      const content = fakeContent(locale);
      return {
        ...content,
        classes: content.classes.filter(
          (item) => item.name !== "Strength & Tempo",
        ),
      };
    });
    await renderPage("en");
    expect(document.getElementById("strength-and-tempo")).toBeNull();
    expect(screen.queryByText("TEST EN GOAL 2")).toBeNull();
    screen.getByText("TEST EN GOAL 1");
    screen.getByText("TEST EN GOAL 3");
    screen.getByRole("link", { name: "TEST EN SEE PRICES" });
  });

  // The same banner as the bottom of the Home page (CallToAction).
  it("ends with the drop-in banner", async () => {
    await renderPage("en");
    // CallToAction as-is: its line is a paragraph, not a heading.
    screen.getByText("TEST EN DROP IN");
    screen.getByRole("link", { name: "TEST EN SCHEDULE" });
  });

  it("puts the parts in the mock-up's order", async () => {
    await renderPage("en");
    const parts = [
      screen.getByRole("heading", { level: 1, name: "TEST EN TITLE" }),
      screen.getByRole("heading", { level: 2, name: "TEST EN CHOOSE" }),
      document.getElementById("bike-and-beats")!,
      screen.getByRole("heading", { level: 3, name: "TEST EN WHICH CLASS" }),
      screen.getByText("TEST EN DROP IN"),
    ];
    for (let i = 1; i < parts.length; i++) {
      expect(isBefore(parts[i - 1], parts[i]), `part ${i} after ${i - 1}`).toBe(
        true,
      );
    }
  });

  it("is 'not found' for a language the site doesn't have", async () => {
    await expect(renderPage("fr")).rejects.toMatchObject(notFoundError);
    expect(getClassesPage).not.toHaveBeenCalled();
  });

  // Nothing published in the Studio yet (FLU-119): no empty page.
  it("is 'not found' while the classesPage entry isn't published", async () => {
    vi.mocked(getClassesPage).mockResolvedValue(null);
    await expect(renderPage("en")).rejects.toMatchObject(notFoundError);
  });

  // The browser tab and search results, built like the Policies page's.
  describe("generateMetadata", () => {
    // FLU-137: a shared link shows a class, not the Home page's hero.
    it.each(["en", "es"] as const)(
      "shares the first class's %s photo with its alt text",
      async (locale) => {
        const metadata = await generateMetadata(params(locale));
        expect(metadata.openGraph?.images).toEqual([
          expect.objectContaining({
            url: "https://cdn.sanity.io/images/p/d/share-1.jpg",
            alt: `TEST ${locale.toUpperCase()} SECTION PHOTO 1`,
          }),
        ]);
      },
    );

    it("shares the Home page's picture when no class is ready", async () => {
      vi.mocked(getClassesPage).mockImplementation(async (locale) => ({
        ...fakeContent(locale),
        classes: [],
        shareImage: undefined,
      }));
      const metadata = await generateMetadata(params("en"));
      expect(metadata.openGraph?.images).toEqual([
        expect.objectContaining({ url: `${siteUrl}/images/og-image.jpg` }),
      ]);
    });

    it.each(["en", "es"] as const)(
      "gives the %s page its title with the studio's name, and its description",
      async (locale) => {
        const metadata = await generateMetadata(params(locale));
        const LANG = locale.toUpperCase();
        expect(metadata.title).toBe(`TEST ${LANG} TITLE | ${studio.name}`);
        expect(metadata.description).toBe(`TEST ${LANG} DESCRIPTION`);
      },
    );

    it.each(["en", "es"] as const)(
      "points the %s page to itself as canonical, and to the page in both languages",
      async (locale) => {
        const metadata = await generateMetadata(params(locale));
        expect(metadata.alternates?.canonical).toBe(
          `${siteUrl}/${locale}/classes`,
        );
        expect(metadata.alternates?.languages).toEqual({
          en: `${siteUrl}/en/classes`,
          es: `${siteUrl}/es/classes`,
          "x-default": `${siteUrl}/en/classes`,
        });
      },
    );

    it("is 'not found' for a language the site doesn't have", async () => {
      await expect(generateMetadata(params("fr"))).rejects.toMatchObject(
        notFoundError,
      );
    });

    it("is 'not found' while the classesPage entry isn't published", async () => {
      vi.mocked(getClassesPage).mockResolvedValue(null);
      await expect(generateMetadata(params("en"))).rejects.toMatchObject(
        notFoundError,
      );
    });
  });
});
