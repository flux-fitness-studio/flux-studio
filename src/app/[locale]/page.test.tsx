import { describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import en from "@/dictionaries/en.json";
import es from "@/dictionaries/es.json";
import { getAbout } from "@/lib/sanity/about";
import { getClasses } from "@/lib/sanity/classes";
import { getClassesPage } from "@/lib/sanity/classesPage";
import { getCoaches } from "@/lib/sanity/coaches";
import { getCoachesPage } from "@/lib/sanity/coachesPage";
import { getFaq } from "@/lib/sanity/faq";
import { getHeroSection } from "@/lib/sanity/heroSection";
import { getStudioDetails } from "@/lib/sanity/studioDetails";
import { fitcoPackagesUrl, fitcoScheduleUrl } from "@/lib/site";
import HomePage, { generateMetadata } from "./page";

// Fake getAbout, getStudioDetails, getClasses, getClassesPage, getCoaches,
// getCoachesPage and
// getFaq, so the tests never call the real Sanity database.
vi.mock("@/lib/sanity/about", () => ({
  getAbout: vi.fn(async () => ({
    title: "TEST ABOUT TITLE",
    intro: "TEST ABOUT INTRO",
    photos: [
      { src: "https://cdn.sanity.io/images/p/d/a.jpg", alt: "TEST PHOTO" },
    ],
  })),
}));
vi.mock("@/lib/sanity/studioDetails", () => ({
  getStudioDetails: vi.fn(async () => ({
    phone: "+52 111 222 3333",
    address: {
      street: "TEST STREET 1",
      city: "TEST CITY",
      region: "TEST STATE",
      postalCode: "12345",
    },
    hoursLines: ["TEST HOURS LINE"],
    hours: [{ days: ["Monday"], opens: "06:30", closes: "11:30" }],
  })),
}));
vi.mock("@/lib/sanity/classes", () => ({
  getClasses: vi.fn(async () => ({
    title: "TEST CLASSES TITLE",
    intro: "TEST CLASSES INTRO",
    cards: [
      {
        name: "Bike & Beats",
        src: "https://cdn.sanity.io/images/p/d/b.jpg",
        alt: "TEST CLASS PHOTO",
      },
    ],
  })),
}));
// The Classes page's content: the Home cards only link to classes with a
// section there.
vi.mock("@/lib/sanity/classesPage", () => ({
  getClassesPage: vi.fn(async () => ({
    title: "TEST CLASSES PAGE TITLE",
    intro: "TEST CLASSES PAGE INTRO",
    classes: [{ name: "Bike & Beats" }],
  })),
}));
vi.mock("@/lib/sanity/coaches", () => ({
  getCoaches: vi.fn(async () => ({
    title: "TEST COACHES TITLE",
    intro: "TEST COACHES INTRO",
    coaches: [
      {
        name: "TEST COACH",
        src: "https://cdn.sanity.io/images/p/d/c.jpg",
        alt: "TEST PORTRAIT",
        classes: ["Bike & Beats"],
        headCoach: true,
      },
    ],
  })),
}));
// The Coaches page's content (FLU-127): "Meet the coaches" only shows once
// it's published (FLU-128).
vi.mock("@/lib/sanity/coachesPage", () => ({
  getCoachesPage: vi.fn(async () => ({
    title: "TEST COACHES PAGE TITLE",
    intro: "TEST COACHES PAGE INTRO",
    coaches: [],
  })),
}));
// The hero's words (FLU-141). null until the entry is published: then the
// page uses the dictionary's words.
vi.mock("@/lib/sanity/heroSection", () => ({
  getHeroSection: vi.fn(async () => ({
    motto: ["TEST HERO MOTTO 1", "TEST HERO MOTTO 2"],
    hook: "TEST HERO HOOK",
    title: "TEST HERO TITLE",
    body: "TEST HERO BODY",
    book: "TEST HERO BOOK",
    prices: "TEST HERO PRICES",
  })),
}));
vi.mock("@/lib/sanity/faq", () => ({
  getFaq: vi.fn(async () => [
    { question: "TEST QUESTION", answer: "TEST ANSWER" },
  ]),
}));
// jsdom (the fake browser the tests use) can't play videos, and the Video has
// its own tests (Video.test.tsx), so here it's a stand-in that shows only
// what goes on it (the Hero's motto).
vi.mock("@/components/sections/Video", () => ({
  Video: ({ children }: { children?: React.ReactNode }) => <>{children}</>,
}));

// The page is an async Server Component: call it like a function with the
// URL's params, then render what it returns.
async function renderPage(locale: string) {
  return render(await HomePage({ params: Promise.resolve({ locale }) }));
}

// The search-engine data (JSON-LD) in the page's hidden script.
function jsonLdIn(container: HTMLElement) {
  const script = container.querySelector('script[type="application/ld+json"]');
  return JSON.parse(script?.textContent ?? "null");
}

describe("HomePage", () => {
  it("shows the About section from Sanity, in the page's language", async () => {
    await renderPage("es");
    expect(getAbout).toHaveBeenCalledWith("es");
    screen.getByRole("heading", { level: 2, name: "TEST ABOUT TITLE" });
  });

  it("puts About before the FAQ", async () => {
    await renderPage("es");
    const about = screen.getByRole("heading", { name: "TEST ABOUT TITLE" });
    const faq = screen.getByRole("heading", { name: es.faq.title });
    expect(about.compareDocumentPosition(faq)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
  });

  // getAbout returns null until the About entry is published in the Studio.
  it("leaves out About, but still shows the rest, when there's no About entry", async () => {
    vi.mocked(getAbout).mockResolvedValueOnce(null);
    await renderPage("es");
    expect(screen.queryByText("TEST ABOUT TITLE")).toBeNull();
    screen.getByText("TEST QUESTION");
  });

  // Visit us and the search-engine data get the same Studio details, so
  // they can't disagree.
  it("gives the Studio details to Visit us and the search-engine data", async () => {
    const { container } = await renderPage("es");
    expect(getStudioDetails).toHaveBeenCalledWith("es");
    screen.getByText("TEST HOURS LINE");
    expect(jsonLdIn(container)).toMatchObject({
      telephone: "+52 111 222 3333",
      address: { streetAddress: "TEST STREET 1" },
    });
  });

  // getStudioDetails returns null until the entry is published in the Studio.
  it("leaves out Visit us, but still shows About and the Call to Action, when there are no Studio details", async () => {
    vi.mocked(getStudioDetails).mockResolvedValueOnce(null);
    const { container } = await renderPage("es");
    expect(screen.queryByText(es.about.visitTitle)).toBeNull();
    screen.getByText("TEST ABOUT TITLE");
    screen.getByText(es.callToAction.title);
    expect(jsonLdIn(container)).not.toHaveProperty("telephone");
  });

  // The map moved from About to the end of the page (01-02, a web
  // developer's review): Visit us sits after the FAQ, directly above the
  // Call to Action line, with nothing between them (the owner's SEO doc:
  // "Find us", then the closing call to action).
  it("puts Visit us after the FAQ, directly above the Call to Action", async () => {
    await renderPage("es");
    const faq = screen.getByRole("heading", { name: es.faq.title });
    const visit = screen.getByRole("heading", { name: es.about.visitTitle });
    const callToAction = screen.getByText(es.callToAction.title);
    expect(faq.compareDocumentPosition(visit)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
    expect(visit.compareDocumentPosition(callToAction)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
    // One closing area: the same <section> holds both.
    expect(visit.closest("section")).toBe(callToAction.closest("section"));
  });

  // Visit us no longer depends on the About entry.
  it("still shows Visit us when there's no About entry", async () => {
    vi.mocked(getAbout).mockResolvedValueOnce(null);
    await renderPage("es");
    screen.getByRole("heading", { name: es.about.visitTitle });
  });

  it("shows the Coaches section from Sanity, in the page's language", async () => {
    await renderPage("es");
    expect(getCoaches).toHaveBeenCalledWith("es");
    screen.getByRole("heading", { level: 2, name: "TEST COACHES TITLE" });
  });

  // The head coach's card gets the dictionary's "Head coach" words, in the
  // page's language. (The slider repeats the cards to loop, so getAll.)
  it.each([
    ["en", en],
    ["es", es],
  ] as const)(
    "labels the head coach on the %s Home page",
    async (locale, dict) => {
      await renderPage(locale);
      expect(
        screen.getAllByText(dict.coaches.headCoach).length,
      ).toBeGreaterThan(0);
    },
  );

  it("shows the Classes section from Sanity, in the page's language", async () => {
    await renderPage("es");
    expect(getClasses).toHaveBeenCalledWith("es");
    screen.getByRole("heading", { level: 2, name: "TEST CLASSES TITLE" });
  });

  // getClasses returns null until the Classes section heading is published.
  it("leaves out Classes, but still shows the rest, when there's no Classes heading", async () => {
    vi.mocked(getClasses).mockResolvedValueOnce(null);
    await renderPage("es");
    expect(screen.queryByText("TEST CLASSES TITLE")).toBeNull();
    screen.getByText("TEST QUESTION");
  });

  // FLU-118: a card links to its class on the Classes page only when the
  // page is published with that class, never to a 404.
  it("links the class cards to the Classes page once it's published", async () => {
    await renderPage("es");
    expect(getClassesPage).toHaveBeenCalledWith("es");
    const photo = screen.getByRole("img", { name: "TEST CLASS PHOTO" });
    expect(photo.closest("a")?.getAttribute("href")).toBe(
      "/es/classes#bike-and-beats",
    );
  });

  it("leaves the class cards unlinked while the Classes page isn't published", async () => {
    vi.mocked(getClassesPage).mockResolvedValueOnce(null);
    await renderPage("es");
    const photo = screen.getByRole("img", { name: "TEST CLASS PHOTO" });
    expect(photo.closest("a")).toBeNull();
    screen.getByText("TEST CLASSES TITLE");
  });

  // Order on the page: About, Classes, Coaches, FAQ.
  it("puts Classes after About and before Coaches", async () => {
    await renderPage("es");
    const about = screen.getByRole("heading", { name: "TEST ABOUT TITLE" });
    const classes = screen.getByRole("heading", { name: "TEST CLASSES TITLE" });
    const coaches = screen.getByRole("heading", { name: "TEST COACHES TITLE" });
    expect(about.compareDocumentPosition(classes)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
    expect(classes.compareDocumentPosition(coaches)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
  });

  it("puts Coaches after About and before the FAQ", async () => {
    await renderPage("es");
    const about = screen.getByRole("heading", { name: "TEST ABOUT TITLE" });
    const coaches = screen.getByRole("heading", { name: "TEST COACHES TITLE" });
    const faq = screen.getByRole("heading", { name: es.faq.title });
    expect(about.compareDocumentPosition(coaches)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
    expect(coaches.compareDocumentPosition(faq)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
  });

  // getCoaches returns null until the Coaches section heading is published.
  it("leaves out Coaches, but still shows the rest, when there's no Coaches heading", async () => {
    vi.mocked(getCoaches).mockResolvedValueOnce(null);
    await renderPage("es");
    expect(screen.queryByText("TEST COACHES TITLE")).toBeNull();
    screen.getByText("TEST QUESTION");
  });

  it("shows the FAQ from Sanity, in the page's language", async () => {
    await renderPage("es");
    expect(getFaq).toHaveBeenCalledWith("es");
    screen.getByText("TEST QUESTION");
  });

  // FLU-109: the closing band comes back, after the FAQ.
  it("ends with the Call to Action, after the FAQ", async () => {
    await renderPage("es");
    const faq = screen.getByRole("heading", { name: es.faq.title });
    const callToAction = screen.getByText(es.callToAction.title);
    expect(faq.compareDocumentPosition(callToAction)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
  });

  it("gives the FAQ its title from the dictionary", async () => {
    await renderPage("es");
    screen.getByRole("heading", { level: 2, name: es.faq.title });
  });

  // FLU-128: "Explore all classes" and "Meet the coaches" buttons, each only
  // once the page it opens is published, so they never lead to "page not
  // found".
  describe("the Classes and Coaches page buttons (FLU-128)", () => {
    it.each(["en", "es"] as const)(
      "links 'Explore all classes' and 'Meet the coaches' to the /%s pages",
      async (locale) => {
        await renderPage(locale);
        const dict = locale === "es" ? es : en;
        expect(getCoachesPage).toHaveBeenCalledWith(locale);
        expect(
          screen
            .getByRole("link", { name: dict.classes.exploreAll })
            .getAttribute("href"),
        ).toBe(`/${locale}/classes`);
        expect(
          screen
            .getByRole("link", { name: dict.coaches.meetAll })
            .getAttribute("href"),
        ).toBe(`/${locale}/coaches`);
      },
    );

    it("puts each button in its own section", async () => {
      const { container } = await renderPage("en");
      const classes = container.querySelector("#classes")!;
      const coaches = container.querySelector("#coaches")!;
      expect(
        classes.contains(
          screen.getByRole("link", { name: en.classes.exploreAll }),
        ),
      ).toBe(true);
      expect(
        coaches.contains(
          screen.getByRole("link", { name: en.coaches.meetAll }),
        ),
      ).toBe(true);
    });

    it("leaves out 'Explore all classes' while the Classes page isn't published", async () => {
      vi.mocked(getClassesPage).mockResolvedValueOnce(null);
      await renderPage("en");
      expect(
        screen.queryByRole("link", { name: en.classes.exploreAll }),
      ).toBeNull();
      screen.getByRole("link", { name: en.coaches.meetAll });
    });

    it("leaves out 'Meet the coaches' while the Coaches page isn't published", async () => {
      vi.mocked(getCoachesPage).mockResolvedValueOnce(null);
      await renderPage("en");
      expect(
        screen.queryByRole("link", { name: en.coaches.meetAll }),
      ).toBeNull();
      screen.getByRole("link", { name: en.classes.exploreAll });
      // The Coaches section itself still shows.
      screen.getByRole("heading", { level: 2, name: "TEST COACHES TITLE" });
    });
  });

  // FLU-141: the hook under the video. Its words are editable in Sanity.
  describe("the hero (FLU-141)", () => {
    it("shows the hero's words from Sanity, in the page's language", async () => {
      await renderPage("es");
      expect(getHeroSection).toHaveBeenCalledWith("es");
      screen.getByRole("heading", { level: 1, name: "TEST HERO TITLE" });
      screen.getByText("TEST HERO MOTTO 1");
      screen.getByText("TEST HERO HOOK");
      screen.getByText("TEST HERO BODY");
      screen.getByRole("link", { name: "TEST HERO BOOK" });
      screen.getByRole("link", { name: "TEST HERO PRICES" });
    });

    it.each([
      ["en", en],
      ["es", es],
    ] as const)(
      "uses the dictionary's words on /%s while the Sanity entry isn't published",
      async (locale, dict) => {
        vi.mocked(getHeroSection).mockResolvedValueOnce(null);
        await renderPage(locale);
        screen.getByRole("heading", { level: 1, name: dict.hero.title });
        screen.getByText(dict.hero.motto[0]);
        screen.getByText(dict.hero.hook);
        screen.getByText(dict.hero.body);
        expect(
          screen.getAllByRole("link", { name: dict.hero.book }).length,
        ).toBeGreaterThan(0);
      },
    );

    it("has only one main heading (h1), the hero's", async () => {
      await renderPage("en");
      expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    });

    it("sends Book a class to our Schedule page and See prices to our Pricing page", async () => {
      await renderPage("en");
      expect(
        screen
          .getByRole("link", { name: "TEST HERO BOOK" })
          .getAttribute("href"),
      ).toBe("/en/schedule");
      expect(
        screen
          .getByRole("link", { name: "TEST HERO PRICES" })
          .getAttribute("href"),
      ).toBe("/en/pricing");
    });

    it.each(["en", "es"] as const)(
      "sends the closing band's View schedule and See prices to our own pages (%s)",
      async (locale) => {
        await renderPage(locale);
        const dict = { en, es }[locale].callToAction;
        const band = screen.getByText(dict.title).parentElement!;
        expect(
          within(band)
            .getByRole("link", { name: dict.schedule })
            .getAttribute("href"),
        ).toBe(`/${locale}/schedule`);
        expect(
          within(band)
            .getByRole("link", { name: dict.cta })
            .getAttribute("href"),
        ).toBe(`/${locale}/pricing`);
        for (const link of [fitcoScheduleUrl, fitcoPackagesUrl]) {
          expect(document.querySelector(`a[href="${link}"]`)).toBeNull();
        }
      },
    );

    it("puts the hero before About", async () => {
      await renderPage("en");
      const hero = screen.getByRole("heading", { level: 1 });
      const about = screen.getByRole("heading", { name: "TEST ABOUT TITLE" });
      expect(hero.compareDocumentPosition(about)).toBe(
        Node.DOCUMENT_POSITION_FOLLOWING,
      );
    });
  });

  // The Google title matches the keyword h1 (FLU-141).
  it.each([
    ["en", en],
    ["es", es],
  ] as const)(
    "gives the /%s page the dictionary's Google title",
    async (locale, dict) => {
      const metadata = await generateMetadata({
        params: Promise.resolve({ locale }),
      });
      expect(metadata.title).toBe(dict.meta.title);
    },
  );
});
