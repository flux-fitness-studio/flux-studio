// Tests for the i18n helper (src/lib/i18n.ts): which languages the site
// supports, and loading the right dictionary for each one.
import { describe, expect, it } from "vitest";
import { getDictionary, hasLocale } from "./i18n";

describe("i18n", () => {
  it("hasLocale returns true for en and es", () => {
    expect(hasLocale("en")).toBe(true);
    expect(hasLocale("es")).toBe(true);
  });

  it("hasLocale returns false for other languages (e.g. fr)", () => {
    expect(hasLocale("fr")).toBe(false);
  });

  it("getDictionary returns the Spanish text for es", async () => {
    const dict = await getDictionary("es");
    expect(dict?.header.schedule).toBe("Horarios");
  });

  it("getDictionary returns null for other languages (e.g. fr)", async () => {
    expect(await getDictionary("fr")).toBeNull();
  });

  // FLU-108: the chat's quick replies are Schedule and Pricing only. The
  // Classes one was removed before FLU-118 added the Classes page. Only the
  // keys are checked here; the wording is the studio's.
  it.each(["en", "es"])(
    "the %s chat has two quick replies: schedule and pricing",
    async (locale) => {
      const dict = await getDictionary(locale);
      expect(Object.keys(dict!.chat.chips)).toEqual(["schedule", "pricing"]);
    },
  );

  // The chat launcher's hover text ("Ask me anything" / "Pregúntame algo"),
  // shown instead of chat.launcher while the pill is hovered. Only checked to
  // be there and different; the wording is the studio's.
  it.each(["en", "es"])(
    "the %s chat has a launcherHover text, different from the launcher's",
    async (locale) => {
      const dict = await getDictionary(locale);
      const chat: Record<string, unknown> = dict!.chat;
      expect(typeof chat.launcherHover).toBe("string");
      expect((chat.launcherHover as string).trim()).not.toBe("");
      expect(chat.launcherHover).not.toBe(chat.launcher);
    },
  );

  // FLU-118: the Classes page's fixed text. Only checked to be there, in both
  // languages; the wording is the studio's. The banner at the bottom reuses
  // callToAction ("Visiting Puerto Escondido? Drop-ins welcome."), already
  // checked by its own section.
  describe("the Classes page (FLU-118)", () => {
    function filled(value: unknown) {
      return typeof value === "string" && value.trim() !== "";
    }

    it.each(["en", "es"])(
      "the %s nav bar has a Classes label",
      async (locale) => {
        const dict = await getDictionary(locale);
        expect(filled(dict!.header.classes)).toBe(true);
      },
    );

    it.each(["en", "es"])(
      "the %s Classes page has all its labels",
      async (locale) => {
        const dict = await getDictionary(locale);
        const page = dict!.classesPage;
        for (const key of [
          "description", // for search results (meta description)
          "choose", // "Choose your class"
          "seeMore", // "See more" (ClassPicker draws the ↓)
          "whoFor", // "Who it's for"
          "book", // "Book …", before the class name
          "minutes", // after durationMinutes: "45 min"
        ] as const) {
          expect(filled(page[key]), key).toBe(true);
        }
        // No arrow in the text: screen readers would read it aloud.
        expect(page.seeMore, "seeMore").not.toMatch(/[↓↗→]/);
        expect(filled(page.match.title), "match.title").toBe(true);
        // The 4th row: "Want all three? Mix them with a class pack." and its
        // "See prices" link.
        expect(filled(page.match.pack.text), "match.pack.text").toBe(true);
        expect(filled(page.match.pack.link), "match.pack.link").toBe(true);
      },
    );

    // "Which class is right for you?": a row per class (3 in the mock-up),
    // each a goal and the class it points to. Class names are never
    // translated, so both languages point to the same classes, in the same
    // order.
    it("has the same 3 'Which class is right for you?' class rows in both languages", async () => {
      const en = (await getDictionary("en"))!.classesPage.match.rows;
      const es = (await getDictionary("es"))!.classesPage.match.rows;
      expect(en).toHaveLength(3);
      expect(es.map((row) => row.name)).toEqual(en.map((row) => row.name));
      for (const row of [...en, ...es]) {
        expect(filled(row.goal), "goal").toBe(true);
        expect(filled(row.name), "name").toBe(true);
      }
    });
  });

  // FLU-128: the Home page's "Explore all classes" and "Meet the coaches"
  // buttons. Both languages have the same keys in these two blocks, filled
  // in; the wording is the studio's.
  describe("the Home page's Classes and Coaches buttons (FLU-128)", () => {
    it("has the same keys in the classes and coaches blocks in both languages", async () => {
      const en = (await getDictionary("en"))!;
      const es = (await getDictionary("es"))!;
      expect(Object.keys(es.classes).sort()).toEqual(
        Object.keys(en.classes).sort(),
      );
      expect(Object.keys(es.coaches).sort()).toEqual(
        Object.keys(en.coaches).sort(),
      );
    });

    it.each(["en", "es"])(
      "the %s Home page has both button labels, filled in",
      async (locale) => {
        const dict = (await getDictionary(locale))!;
        for (const [key, value] of [
          ["classes.exploreAll", dict.classes.exploreAll],
          ["coaches.meetAll", dict.coaches.meetAll],
        ]) {
          expect(typeof value, key).toBe("string");
          expect(value.trim(), key).not.toBe("");
        }
      },
    );
  });

  // FLU-130: the Wellness page's fixed text and the nav label. The same keys
  // in both languages, all filled in; the wording is the studio's.
  describe("the Wellness page (FLU-130)", () => {
    it("has the same Wellness page keys in both languages", async () => {
      const en = (await getDictionary("en"))!;
      const es = (await getDictionary("es"))!;
      expect(Object.keys(es.wellnessPage).sort()).toEqual(
        Object.keys(en.wellnessPage).sort(),
      );
    });

    it.each(["en", "es"])(
      "the %s dictionary has the Wellness nav label and every page label, filled in",
      async (locale) => {
        const dict = (await getDictionary(locale))!;
        const labels: Record<string, string> = {
          "header.wellness": dict.header.wellness,
          ...Object.fromEntries(
            Object.entries(dict.wellnessPage).map(([key, value]) => [
              `wellnessPage.${key}`,
              value,
            ]),
          ),
        };
        for (const key of [
          "wellnessPage.eyebrow",
          "wellnessPage.location",
          "wellnessPage.book",
          "wellnessPage.bookFacial",
          "wellnessPage.bookBrows",
          "wellnessPage.whatsappFeralFlow",
          "wellnessPage.whatsappSynergy",
          "wellnessPage.instagram",
          "wellnessPage.logoAlt",
        ]) {
          expect(typeof labels[key], key).toBe("string");
          expect(labels[key].trim(), key).not.toBe("");
        }
        expect(dict.header.wellness.trim()).not.toBe("");
      },
    );

    // Brand names stay as they are in both languages.
    it.each(["en", "es"])(
      "keeps Feral Flow and Synergy's names in the %s labels",
      async (locale) => {
        const text = (await getDictionary(locale))!.wellnessPage;
        expect(text.eyebrow).toContain("Feral Flow Holistic");
        expect(text.whatsappFeralFlow).toContain("Feral Flow");
        expect(text.whatsappSynergy).toContain("Synergy");
      },
    );
  });

  // FLU-141: the hook line is the big visual line; the keyword heading is
  // the h1, and the Google title starts with it.
  it("has the hook line as the hero's big line", async () => {
    const en = await getDictionary("en");
    expect(en?.hero.hook).toBe("Fitness Powered By The Beat.");
    expect(en?.hero.title).toBe(
      "Music-Driven Fitness Studio in La Punta, Puerto Escondido",
    );
  });

  it.each(["en", "es"])(
    "starts the %s Google title with the hero's h1",
    async (locale) => {
      const dict = await getDictionary(locale);
      expect(dict?.meta.title.startsWith(dict.hero.title)).toBe(true);
    },
  );

  // The motto is back on the video (Kanami, 01-02), the same in both.
  it.each(["en", "es"])("has the motto in the %s hero text", async (locale) => {
    const dict = await getDictionary(locale);
    expect(dict?.hero.motto).toEqual(["Échale Mami", "Dale Papi"]);
  });

  // The See prices button reuses the CTA section's words.
  it.each(["en", "es"])(
    "has the same See prices words in the %s hero and CTA",
    async (locale) => {
      const dict = await getDictionary(locale);
      expect(dict?.hero.prices).toBe(dict?.callToAction.cta);
    },
  );
});
