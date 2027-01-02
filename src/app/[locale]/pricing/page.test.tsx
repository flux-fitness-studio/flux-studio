// Pricing page (FLU-144): /en/pricing and /es/pricing show Flux's class
// packs and memberships from Sanity (the pricingPage entry) as cards. Buying
// still happens on Fitco, in the same tab (FLU-143). Until the entry is
// published, the dictionary's title and intro and a "See prices on Fitco"
// button. The packs come from Sanity; these tests use fake ones
// (CONTRIBUTING.md).
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import en from "@/dictionaries/en.json";
import es from "@/dictionaries/es.json";
import { getPricingPage, type PricingPageContent } from "@/lib/sanity/pricing";
import { fitcoPackagesUrl, siteUrl } from "@/lib/site";
import PricingPage, { generateMetadata } from "./page";

vi.mock("@/lib/sanity/pricing", () => ({ getPricingPage: vi.fn() }));

const dicts = { en, es };

// Fake Sanity content, in the page's language.
function fakeContent(locale: string): PricingPageContent {
  const LANG = locale.toUpperCase();
  return {
    title: `TEST ${LANG} TITLE`,
    intro: `TEST ${LANG} INTRO`,
    plans: [
      {
        key: "k1",
        name: `TEST ${LANG} PACK 1`,
        price: 1750,
        description: `TEST ${LANG} DESCRIPTION 1`,
        validFor: `TEST ${LANG} VALID 1`,
        buyUrl: "https://fitco.example.com/buy/1",
        highlight: false,
      },
      {
        key: "k2",
        name: `TEST ${LANG} PACK 2`,
        price: 250,
        highlight: true,
      },
    ],
  };
}

const params = (locale: string) => ({
  params: Promise.resolve({ locale }),
});

// The page is an async Server Component: call it like a function with the
// URL's params (a Promise since Next.js 16), then render what it returns.
async function renderPage(locale: string) {
  return render(await PricingPage(params(locale)));
}

// notFound() stops the page with Next.js's 404 error.
const notFoundError = { digest: expect.stringContaining("404") };

// The card (list item) holding a pack's name.
function cardOf(name: string) {
  const card = screen.getByRole("heading", { name }).closest("li");
  if (!card) throw new Error(`${name} isn't in a card`);
  return card;
}

beforeEach(() => {
  vi.mocked(getPricingPage).mockReset();
  vi.mocked(getPricingPage).mockImplementation(async (locale) =>
    fakeContent(locale),
  );
});

describe("PricingPage", () => {
  it("is 'not found' for a language the site doesn't have", async () => {
    await expect(renderPage("fr")).rejects.toMatchObject(notFoundError);
    expect(getPricingPage).not.toHaveBeenCalled();
  });

  describe.each(["en", "es"] as const)(
    "with the packs in Sanity (%s)",
    (locale) => {
      const LANG = locale.toUpperCase();
      const dict = dicts[locale].pricing;

      it("asks Sanity for the packs in this language", async () => {
        await renderPage(locale);
        expect(getPricingPage).toHaveBeenCalledWith(locale);
      });

      it("shows the title from Sanity as the only h1, below the Header", async () => {
        await renderPage(locale);
        const title = screen.getByRole("heading", { level: 1 });
        expect(title.textContent).toBe(`TEST ${LANG} TITLE`);
        expect(title.classList.contains("font-heading")).toBe(true);
        expect(title.closest("section")?.classList.contains("py-section")).toBe(
          true,
        );
        expect(title.closest("main")?.classList.contains("pt-16")).toBe(true);
        screen.getByText(`TEST ${LANG} INTRO`);
      });

      it("shows a card per pack: its name (h2), price in pesos, description and valid-for line", async () => {
        await renderPage(locale);
        expect(screen.getAllByRole("listitem")).toHaveLength(2);
        const card = within(cardOf(`TEST ${LANG} PACK 1`));
        expect(
          card.getByRole("heading", { name: `TEST ${LANG} PACK 1` }).tagName,
        ).toBe("H2");
        card.getByText("$1,750");
        card.getByText("MXN");
        card.getByText(`TEST ${LANG} DESCRIPTION 1`);
        card.getByText(`TEST ${LANG} VALID 1`);
      });

      // FLU-143: Fitco opens in the same tab, so the Back button returns here.
      it("opens each pack's Fitco buy link in the same tab", async () => {
        await renderPage(locale);
        const buy = within(cardOf(`TEST ${LANG} PACK 1`)).getByRole("link", {
          name: `${dict.buy} TEST ${LANG} PACK 1`,
        });
        expect(buy.getAttribute("href")).toBe(
          "https://fitco.example.com/buy/1",
        );
        expect(buy.getAttribute("target")).toBeNull();
      });

      it("opens the Fitco plans page for a pack without a buy link", async () => {
        await renderPage(locale);
        const buy = within(cardOf(`TEST ${LANG} PACK 2`)).getByRole("link", {
          name: `${dict.buy} TEST ${LANG} PACK 2`,
        });
        expect(buy.getAttribute("href")).toBe(fitcoPackagesUrl);
        expect(buy.getAttribute("target")).toBeNull();
      });

      it("marks only the highlighted pack, on a black card", async () => {
        await renderPage(locale);
        const highlighted = cardOf(`TEST ${LANG} PACK 2`);
        const plain = cardOf(`TEST ${LANG} PACK 1`);
        within(highlighted).getByText(dict.highlight);
        expect(within(plain).queryByText(dict.highlight)).toBeNull();
        expect(highlighted.classList.contains("bg-brand-black")).toBe(true);
        expect(plain.classList.contains("bg-brand-black")).toBe(false);
      });

      // Above the cards, at body text size, so it's read before Buy.
      it("says above the cards, at body size, that booking and payment open on Fitco", async () => {
        await renderPage(locale);
        const note = screen.getByText(dict.fitcoNote);
        expect(note.compareDocumentPosition(screen.getByRole("list"))).toBe(
          Node.DOCUMENT_POSITION_FOLLOWING,
        );
        expect(note.className).not.toMatch(/text-\[/);
      });
    },
  );

  it.each([
    ["en", "Booking and payment open on Fitco."],
    ["es", "La reserva y el pago se abren en Fitco."],
  ] as const)("writes the Fitco note in %s as FLU-143 asks", (locale, note) => {
    expect(dicts[locale].pricing.fitcoNote).toBe(note);
  });

  it.each([
    ["en", "Buy on Fitco"],
    ["es", "Compra en Fitco"],
  ] as const)("names Fitco on the %s Buy buttons", (locale, buy) => {
    expect(dicts[locale].pricing.buy).toBe(buy);
  });

  // No empty page while Charlotte hasn't published the prices yet.
  describe.each(["en", "es"] as const)(
    "while Sanity has no packs (%s)",
    (locale) => {
      const dict = dicts[locale].pricing;
      beforeEach(() => {
        vi.mocked(getPricingPage).mockResolvedValue(null);
      });

      it("shows the dictionary's title and intro", async () => {
        await renderPage(locale);
        expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(
          dict.title,
        );
        screen.getByText(dict.intro);
        expect(screen.queryByRole("listitem")).toBeNull();
      });

      it("shows a See prices on Fitco button, in the same tab, with the note", async () => {
        await renderPage(locale);
        const link = screen.getByRole("link", { name: dict.seePrices });
        expect(link.getAttribute("href")).toBe(fitcoPackagesUrl);
        expect(link.getAttribute("target")).toBeNull();
        const note = screen.getByText(dict.fitcoNote);
        expect(note.compareDocumentPosition(link)).toBe(
          Node.DOCUMENT_POSITION_FOLLOWING,
        );
      });
    },
  );

  describe("generateMetadata", () => {
    it.each([
      ["en", "Class Packs & Drop-In Classes | Flux Puerto Escondido"],
      ["es", es.pricing.seoTitle],
    ] as const)(
      "gives the %s page Charlotte's title",
      async (locale, title) => {
        const metadata = await generateMetadata(params(locale));
        expect(metadata.title).toBe(title);
        expect(metadata.description).toBe(dicts[locale].pricing.description);
      },
    );

    it.each(["en", "es"] as const)(
      "points the %s page to itself as canonical, and to both languages",
      async (locale) => {
        const metadata = await generateMetadata(params(locale));
        expect(metadata.alternates?.canonical).toBe(
          `${siteUrl}/${locale}/pricing`,
        );
        expect(metadata.alternates?.languages).toEqual({
          en: `${siteUrl}/en/pricing`,
          es: `${siteUrl}/es/pricing`,
          "x-default": `${siteUrl}/en/pricing`,
        });
      },
    );

    it("doesn't need Sanity (the title is fixed)", async () => {
      vi.mocked(getPricingPage).mockResolvedValue(null);
      const metadata = await generateMetadata(params("en"));
      expect(metadata.title).toBe(en.pricing.seoTitle);
    });

    it("is 'not found' for a language the site doesn't have", async () => {
      await expect(generateMetadata(params("fr"))).rejects.toMatchObject(
        notFoundError,
      );
    });
  });
});
