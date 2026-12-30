// Wellness page (FLU-130): /en/wellness and /es/wellness. Top to bottom:
// 1. the hero (WellnessHero): label, h1, intro, location, Book a treatment
//    and WhatsApp Feral Flow, the photo
// 2. the Feral Flow strip (FeralFlowStrip): logo and quote on sand
// 3. a section per treatment (WellnessTreatments)
// 4. the closing: a sand line, heading, line, Book a treatment and WhatsApp
//    Feral Flow, centred
// Not found for an unknown language, or until the entry is published.
// Sanity content and the dictionary are faked (CONTRIBUTING.md).
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import {
  getWellnessPage,
  type WellnessPageContent,
} from "@/lib/sanity/wellnessPage";
import { siteUrl } from "@/lib/site";
import WellnessPage, { generateMetadata } from "./page";

vi.mock("@/lib/sanity/wellnessPage", () => ({ getWellnessPage: vi.fn() }));

// Fake Sanity content, in the page's language.
function fakeContent(locale: string): WellnessPageContent {
  const LANG = locale.toUpperCase();
  const photo = (n: string) => ({
    src: `https://cdn.sanity.io/images/p/d/${n}.jpg`,
    alt: `TEST ${LANG} PHOTO ${n}`,
  });
  return {
    title: `TEST ${LANG} TITLE`,
    intro: `TEST ${LANG} INTRO`,
    heroPhoto: photo("hero"),
    shareImage: photo("share"),
    quote: `TEST ${LANG} QUOTE`,
    treatments: [
      {
        key: "key1",
        englishTitle: "Holistic Facials",
        title: `TEST ${LANG} FACIALS`,
        text: `TEST ${LANG} FACIALS TEXT`,
        photo: photo("facials"),
      },
      {
        key: "key2",
        englishTitle: "Nutrition and Dietary Consulting",
        title: `TEST ${LANG} NUTRITION`,
        text: `TEST ${LANG} NUTRITION TEXT`,
        photo: photo("nutrition"),
        partner: {
          name: "Synergy Nutrition",
          label: `TEST ${LANG} PARTNER LABEL`,
          whatsappUrl: "https://wa.me/11112223333",
        },
      },
    ],
    closingTitle: `TEST ${LANG} CLOSING TITLE`,
    closingText: `TEST ${LANG} CLOSING TEXT`,
    freshaUrl: "https://www.fresha.com/test",
    whatsappUrl: "https://wa.me/521112223333",
    seoTitle: `TEST ${LANG} SEO TITLE`,
    seoDescription: `TEST ${LANG} SEO DESCRIPTION`,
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
        wellnessPage: {
          eyebrow: `TEST ${LANG} EYEBROW`,
          location: `TEST ${LANG} LOCATION`,
          book: `TEST ${LANG} BOOK`,
          bookFacial: `TEST ${LANG} BOOK FACIAL`,
          bookBrows: `TEST ${LANG} BOOK BROWS`,
          // The real casing: the page shows it in capitals with CSS. Written
          // like this, keepNames finds "Feral Flow" in it, as on the real page.
          whatsappFeralFlow: `TEST ${LANG} WhatsApp Feral Flow`,
          whatsappSynergy: `TEST ${LANG} WhatsApp Synergy`,
          instagram: `TEST ${LANG} INSTAGRAM`,
          logoAlt: `TEST ${LANG} LOGO`,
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
  return render(await WellnessPage(params(locale)));
}

// notFound() stops the page with Next.js's 404 error.
const notFoundError = { digest: expect.stringContaining("404") };

beforeEach(() => {
  vi.mocked(getWellnessPage).mockReset();
  vi.mocked(getWellnessPage).mockImplementation(async (locale) =>
    fakeContent(locale),
  );
});

describe("WellnessPage", () => {
  it.each(["en", "es"] as const)(
    "asks Sanity for the Wellness page in %s",
    async (locale) => {
      await renderPage(locale);
      expect(getWellnessPage).toHaveBeenCalledWith(locale);
    },
  );

  it.each(["en", "es"] as const)(
    "shows the %s hero: label, the only h1, intro, location and photo, below the Header",
    async (locale) => {
      await renderPage(locale);
      const LANG = locale.toUpperCase();
      const title = screen.getByRole("heading", {
        level: 1,
        name: `TEST ${LANG} TITLE`,
      });
      expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
      screen.getByText(`TEST ${LANG} EYEBROW`);
      screen.getByText(`TEST ${LANG} INTRO`);
      screen.getByText(`TEST ${LANG} LOCATION`);
      screen.getByRole("img", { name: `TEST ${LANG} PHOTO hero` });
      const main = title.closest("main")!;
      expect(main.classList.contains("pt-16")).toBe(true);
      expect(main.classList.contains("md:pt-20")).toBe(true);
    },
  );

  it("shows the Feral Flow strip with the logo and quote", async () => {
    await renderPage("es");
    screen.getByRole("img", { name: "TEST ES LOGO" });
    const quote = screen.getByText("TEST ES QUOTE");
    expect(quote.closest(".bg-brand-sand")).not.toBeNull();
  });

  it("shows a section per treatment, with the dictionary's labels", async () => {
    await renderPage("en");
    screen.getByRole("heading", { level: 2, name: "TEST EN FACIALS" });
    screen.getByRole("heading", { level: 2, name: "TEST EN NUTRITION" });
    screen.getByRole("link", { name: "TEST EN BOOK FACIAL" });
    screen.getByText("TEST EN PARTNER LABEL");
    expect(
      screen
        .getByRole("link", { name: "TEST EN WhatsApp Synergy" })
        .getAttribute("href"),
    ).toBe("https://wa.me/11112223333");
  });

  it("ends with the closing, centred: heading, line, Book a treatment and WhatsApp Feral Flow", async () => {
    await renderPage("en");
    const heading = screen.getByRole("heading", {
      level: 2,
      name: "TEST EN CLOSING TITLE",
    });
    const closing = heading.closest("section")!;
    expect(heading.parentElement!.classList.contains("text-center")).toBe(true);
    within(closing).getByText("TEST EN CLOSING TEXT");
    const links = within(closing).getAllByRole("link");
    expect(
      links.map((link) => [link.textContent, link.getAttribute("href")]),
    ).toEqual([
      ["TEST EN BOOK", "https://www.fresha.com/test"],
      ["TEST EN WhatsApp Feral Flow", "https://wa.me/521112223333"],
    ]);
    // A sand line inside the column above it.
    const line = closing.previousElementSibling!;
    expect(line.firstElementChild!.classList.contains("bg-brand-sand")).toBe(
      true,
    );
  });

  // Button is inline-flex: as separate flex items, the space before "Feral
  // Flow" was dropped ("WHATSAPPFERAL FLOW", seen in Chrome). The hero's copy
  // is tested in WellnessHero.test.tsx; this is the closing's.
  it("keeps the space in the closing's WhatsApp Feral Flow button", async () => {
    await renderPage("en");
    const closing = screen
      .getByRole("heading", { level: 2, name: "TEST EN CLOSING TITLE" })
      .closest("section")!;
    const whatsapp = within(closing).getByRole("link", {
      name: "TEST EN WhatsApp Feral Flow",
    });
    // One child (a <span>), not a piece of text beside the name's <span>.
    expect(whatsapp.childNodes).toHaveLength(1);
    expect(whatsapp.firstChild!.nodeName).toBe("SPAN");
    expect(whatsapp.textContent).toBe("TEST EN WhatsApp Feral Flow");
    expect(whatsapp.querySelector("[translate=no]")!.textContent).toBe(
      "Feral Flow",
    );
  });

  // Hero, then the same two buttons the closing repeats.
  it("links Book a treatment and WhatsApp Feral Flow in the hero too", async () => {
    await renderPage("en");
    expect(screen.getAllByRole("link", { name: "TEST EN BOOK" })).toHaveLength(
      2,
    );
    expect(
      screen.getAllByRole("link", { name: "TEST EN WhatsApp Feral Flow" }),
    ).toHaveLength(2);
  });

  it("puts the parts in the mock-up's order", async () => {
    await renderPage("en");
    const parts = [
      screen.getByRole("heading", { level: 1 }),
      screen.getByText("TEST EN QUOTE"),
      screen.getByRole("heading", { level: 2, name: "TEST EN FACIALS" }),
      screen.getByRole("heading", { level: 2, name: "TEST EN NUTRITION" }),
      screen.getByRole("heading", { level: 2, name: "TEST EN CLOSING TITLE" }),
    ];
    for (let i = 1; i < parts.length; i++) {
      expect(
        parts[i - 1].compareDocumentPosition(parts[i]) &
          Node.DOCUMENT_POSITION_FOLLOWING,
        `part ${i} after ${i - 1}`,
      ).toBeTruthy();
    }
  });

  it("has no prices or durations", async () => {
    const { container } = await renderPage("en");
    expect(container.textContent).not.toMatch(/\$|MXN|\bmin\b|minutes/i);
  });

  it("is 'not found' for a language the site doesn't have", async () => {
    await expect(renderPage("fr")).rejects.toMatchObject(notFoundError);
    expect(getWellnessPage).not.toHaveBeenCalled();
  });

  it("is 'not found' while the Wellness entry isn't published", async () => {
    vi.mocked(getWellnessPage).mockResolvedValue(null);
    await expect(renderPage("en")).rejects.toMatchObject(notFoundError);
  });

  describe("generateMetadata", () => {
    // FLU-137: a shared link shows the hero photo, not the Home page's.
    it.each(["en", "es"] as const)(
      "shares the %s hero photo (1200 × 630) with its alt text",
      async (locale) => {
        const metadata = await generateMetadata(params(locale));
        expect(metadata.openGraph?.images).toEqual([
          expect.objectContaining({
            url: "https://cdn.sanity.io/images/p/d/share.jpg",
            alt: `TEST ${locale.toUpperCase()} PHOTO share`,
          }),
        ]);
      },
    );

    // The Google fields from Sanity, as they are (no "| Flux Fitness Studio").
    it.each(["en", "es"] as const)(
      "uses the %s Google title and description from Sanity as they are",
      async (locale) => {
        const metadata = await generateMetadata(params(locale));
        const LANG = locale.toUpperCase();
        expect(metadata.title).toBe(`TEST ${LANG} SEO TITLE`);
        expect(metadata.description).toBe(`TEST ${LANG} SEO DESCRIPTION`);
      },
    );

    it.each(["en", "es"] as const)(
      "points the %s page to itself as canonical, and to the page in both languages",
      async (locale) => {
        const metadata = await generateMetadata(params(locale));
        expect(metadata.alternates?.canonical).toBe(
          `${siteUrl}/${locale}/wellness`,
        );
        expect(metadata.alternates?.languages).toEqual({
          en: `${siteUrl}/en/wellness`,
          es: `${siteUrl}/es/wellness`,
          "x-default": `${siteUrl}/en/wellness`,
        });
      },
    );

    it("is 'not found' for a language the site doesn't have", async () => {
      await expect(generateMetadata(params("fr"))).rejects.toMatchObject(
        notFoundError,
      );
    });

    it("is 'not found' while the Wellness entry isn't published", async () => {
      vi.mocked(getWellnessPage).mockResolvedValue(null);
      await expect(generateMetadata(params("en"))).rejects.toMatchObject(
        notFoundError,
      );
    });
  });
});
