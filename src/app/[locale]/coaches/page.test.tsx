// Coaches page (FLU-127): /en/coaches and /es/coaches. Top to bottom:
// 1. the page's h1 and intro (Sanity, the coachesPage entry, FLU-126)
// 2. filter buttons (All + the classes coaches teach) and the coach cards
//    (CoachDirectory)
// 3. "Found your coach? Book a class with them." and View schedule
// Not found for an unknown language, or until coachesPage is published.
// Sanity content and the dictionary are faked (CONTRIBUTING.md).
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import {
  getCoachesPage,
  type CoachProfile,
  type CoachesPageContent,
} from "@/lib/sanity/coachesPage";
import { fitcoScheduleUrl, siteUrl, studio } from "@/lib/site";
import CoachesPage, { generateMetadata } from "./page";

vi.mock("@/lib/sanity/coachesPage", () => ({ getCoachesPage: vi.fn() }));

function fakeCoach(n: number, classes: string[], LANG: string): CoachProfile {
  return {
    id: `test-coach-${n}`,
    name: `TEST COACH ${n}`,
    classes,
    photo: {
      portrait: `https://cdn.sanity.io/images/p/d/portrait-${n}.jpg`,
      landscape: `https://cdn.sanity.io/images/p/d/landscape-${n}.jpg`,
      alt: `TEST ${LANG} PHOTO ${n}`,
    },
    headCoach: false,
  };
}

// Fake Sanity content, in the page's language.
function fakeContent(locale: string): CoachesPageContent {
  const LANG = locale.toUpperCase();
  return {
    title: `TEST ${LANG} TITLE`,
    intro: `TEST ${LANG} INTRO`,
    coaches: [
      fakeCoach(1, ["Sculpt & Pulse"], LANG),
      fakeCoach(2, ["Bike & Beats", "Strength & Tempo"], LANG),
    ],
    shareImage: {
      src: "https://cdn.sanity.io/images/p/d/share-1.jpg",
      alt: `TEST ${LANG} PHOTO 1`,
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
        coachesPage: {
          description: `TEST ${LANG} DESCRIPTION`,
          filterLabel: `TEST ${LANG} FILTER`,
          all: `TEST ${LANG} ALL`,
          listLabel: `TEST ${LANG} LIST`,
          teaches: `TEST ${LANG} TEACHES`,
          close: `TEST ${LANG} CLOSE`,
          found: `TEST ${LANG} FOUND`,
        },
        callToAction: {
          ...dict.callToAction,
          schedule: `TEST ${LANG} SCHEDULE`,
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
  return render(await CoachesPage(params(locale)));
}

// notFound() stops the page with Next.js's 404 error.
const notFoundError = { digest: expect.stringContaining("404") };

beforeEach(() => {
  vi.mocked(getCoachesPage).mockReset();
  vi.mocked(getCoachesPage).mockImplementation(async (locale) =>
    fakeContent(locale),
  );
});

describe("CoachesPage", () => {
  it.each(["en", "es"] as const)(
    "asks Sanity for the Coaches page in %s",
    async (locale) => {
      await renderPage(locale);
      expect(getCoachesPage).toHaveBeenCalledWith(locale);
    },
  );

  it.each(["en", "es"] as const)(
    "shows the %s title from Sanity as the only h1, and the intro, below the Header",
    async (locale) => {
      await renderPage(locale);
      const LANG = locale.toUpperCase();
      const title = screen.getByRole("heading", {
        level: 1,
        name: `TEST ${LANG} TITLE`,
      });
      expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
      screen.getByText(`TEST ${LANG} INTRO`);
      const main = title.closest("main")!;
      expect(main.classList.contains("pt-16")).toBe(true);
      expect(main.classList.contains("md:pt-20")).toBe(true);
    },
  );

  it("shows a card per coach, with the labels from the dictionary", async () => {
    await renderPage("es");
    const list = screen.getByRole("list", { name: "TEST ES LIST" });
    expect(within(list).getAllByRole("listitem")).toHaveLength(2);
    screen.getByRole("img", { name: "TEST ES PHOTO 1" });
  });

  // The site's usual class order (the "Which class" rows), not the order
  // coaches happen to list them in.
  it("puts the class filter buttons in the site's usual order", async () => {
    await renderPage("en");
    const group = screen.getByRole("group", { name: "TEST EN FILTER" });
    expect(
      within(group)
        .getAllByRole("button")
        .map((button) => button.textContent),
    ).toEqual([
      "TEST EN ALL",
      "Bike & Beats",
      "Strength & Tempo",
      "Sculpt & Pulse",
    ]);
  });

  // A filter never shows an empty grid.
  it("leaves out a class filter that no coach teaches", async () => {
    vi.mocked(getCoachesPage).mockImplementation(async (locale) => {
      const content = fakeContent(locale);
      return { ...content, coaches: [content.coaches[0]] };
    });
    await renderPage("en");
    const group = screen.getByRole("group", { name: "TEST EN FILTER" });
    expect(
      within(group)
        .getAllByRole("button")
        .map((button) => button.textContent),
    ).toEqual(["TEST EN ALL", "Sculpt & Pulse"]);
  });

  it("ends with 'Found your coach?' and View schedule (Fitco, new tab), after the cards", async () => {
    await renderPage("en");
    const found = screen.getByText("TEST EN FOUND");
    expect(found.classList.contains("font-heading")).toBe(true);
    expect(found.classList.contains("text-[22px]")).toBe(true);
    expect(found.classList.contains("md:text-[30px]")).toBe(true);
    const schedule = screen.getByRole("link", { name: "TEST EN SCHEDULE" });
    expect(schedule.getAttribute("href")).toBe(fitcoScheduleUrl);
    expect(schedule.getAttribute("target")).toBe("_blank");
    const list = screen.getByRole("list", { name: "TEST EN LIST" });
    expect(
      list.compareDocumentPosition(found) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("is 'not found' for a language the site doesn't have", async () => {
    await expect(renderPage("fr")).rejects.toMatchObject(notFoundError);
    expect(getCoachesPage).not.toHaveBeenCalled();
  });

  // Nothing published in the Studio yet (FLU-126): no empty page.
  it("is 'not found' while the coachesPage entry isn't published", async () => {
    vi.mocked(getCoachesPage).mockResolvedValue(null);
    await expect(renderPage("en")).rejects.toMatchObject(notFoundError);
  });

  describe("generateMetadata", () => {
    // FLU-137: a shared link shows a coach, not the Home page's hero.
    it.each(["en", "es"] as const)(
      "shares the first coach's %s photo with its alt text",
      async (locale) => {
        const metadata = await generateMetadata(params(locale));
        expect(metadata.openGraph?.images).toEqual([
          expect.objectContaining({
            url: "https://cdn.sanity.io/images/p/d/share-1.jpg",
            alt: `TEST ${locale.toUpperCase()} PHOTO 1`,
          }),
        ]);
      },
    );

    it("shares the Home page's picture when no coach is ready", async () => {
      vi.mocked(getCoachesPage).mockImplementation(async (locale) => ({
        ...fakeContent(locale),
        coaches: [],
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
          `${siteUrl}/${locale}/coaches`,
        );
        expect(metadata.alternates?.languages).toEqual({
          en: `${siteUrl}/en/coaches`,
          es: `${siteUrl}/es/coaches`,
          "x-default": `${siteUrl}/en/coaches`,
        });
      },
    );

    it("is 'not found' for a language the site doesn't have", async () => {
      await expect(generateMetadata(params("fr"))).rejects.toMatchObject(
        notFoundError,
      );
    });

    it("is 'not found' while the coachesPage entry isn't published", async () => {
      vi.mocked(getCoachesPage).mockResolvedValue(null);
      await expect(generateMetadata(params("en"))).rejects.toMatchObject(
        notFoundError,
      );
    });
  });
});
