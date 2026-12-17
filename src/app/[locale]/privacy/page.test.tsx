// Privacy page (FLU-73): /en/privacy and /es/privacy show the privacy policy
// from the dictionary (privacy in en.json and es.json): a title, an intro,
// then sections, each with a heading and its paragraphs. The approved text
// comes from FLU-102; these tests use fake text (CONTRIBUTING.md, "Text").
import { describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import PrivacyPage from "./page";

// Fake privacy text for each language, so text typed straight into the page
// can't pass, and the tests don't depend on wording Charlotte may change.
const fakePrivacy = {
  en: {
    title: "TEST EN PRIVACY TITLE",
    intro: "TEST EN INTRO",
    sections: [
      {
        heading: "TEST EN SECTION 1",
        paragraphs: ["TEST EN PARAGRAPH 1A", "TEST EN PARAGRAPH 1B"],
      },
      { heading: "TEST EN SECTION 2", paragraphs: ["TEST EN PARAGRAPH 2A"] },
    ],
  },
  es: {
    title: "TEST ES PRIVACY TITLE",
    intro: "TEST ES INTRO",
    sections: [
      {
        heading: "TEST ES SECTION 1",
        paragraphs: ["TEST ES PARAGRAPH 1A", "TEST ES PARAGRAPH 1B"],
      },
      { heading: "TEST ES SECTION 2", paragraphs: ["TEST ES PARAGRAPH 2A"] },
    ],
  },
};

// The real getDictionary, with the privacy text swapped for the fake one.
vi.mock("@/lib/i18n", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/lib/i18n")>();
  return {
    ...original,
    getDictionary: vi.fn(async (locale: string) => {
      const dict = await original.getDictionary(locale);
      if (!dict) return null;
      return {
        ...dict,
        privacy: fakePrivacy[locale as keyof typeof fakePrivacy],
      };
    }),
  };
});

// The page is an async Server Component: call it like a function with the
// URL's params (a Promise since Next.js 16), then render what it returns.
async function renderPage(locale: string) {
  return render(await PrivacyPage({ params: Promise.resolve({ locale }) }));
}

// Is b after a in the page?
function comesAfter(a: Node, b: Node) {
  return Boolean(
    a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING,
  );
}

describe("PrivacyPage", () => {
  it.each(["en", "es"] as const)(
    "shows the %s title as the page's h1 (Heading), inside a Section",
    async (locale) => {
      await renderPage(locale);
      const title = screen.getByRole("heading", {
        level: 1,
        name: fakePrivacy[locale].title,
      });
      // Heading's look: the serif heading font.
      expect(title.classList.contains("font-heading")).toBe(true);
      // Section: a <section> with the site's section spacing.
      const section = title.closest("section");
      expect(section).not.toBeNull();
      expect(section?.classList.contains("py-section")).toBe(true);
      // The only h1 on the page.
      expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    },
  );

  it.each(["en", "es"] as const)(
    "shows the %s intro under the title",
    async (locale) => {
      await renderPage(locale);
      const title = screen.getByRole("heading", { level: 1 });
      const intro = screen.getByText(fakePrivacy[locale].intro);
      expect(intro.tagName).toBe("P");
      expect(comesAfter(title, intro)).toBe(true);
    },
  );

  it.each(["en", "es"] as const)(
    "shows each %s section as an h2 (Heading) followed by its paragraphs, in order",
    async (locale) => {
      const { container } = await renderPage(locale);
      const { sections } = fakePrivacy[locale];

      const headings = screen.getAllByRole("heading", { level: 2 });
      expect(headings.map((heading) => heading.textContent)).toEqual(
        sections.map((section) => section.heading),
      );

      let previous: Node = screen.getByText(fakePrivacy[locale].intro);
      sections.forEach((section, index) => {
        const heading = headings[index];
        expect(heading.classList.contains("font-heading")).toBe(true);
        expect(comesAfter(previous, heading)).toBe(true);
        previous = heading;
        for (const text of section.paragraphs) {
          const paragraph = within(container).getByText(text);
          expect(paragraph.tagName).toBe("P");
          expect(comesAfter(previous, paragraph)).toBe(true);
          previous = paragraph;
        }
      });
    },
  );

  it("shows only the page's own language", async () => {
    await renderPage("es");
    expect(screen.queryByText(fakePrivacy.en.title)).toBeNull();
    expect(screen.queryByText(fakePrivacy.en.intro)).toBeNull();
  });
});
