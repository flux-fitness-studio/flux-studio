// getClassesPage: the Classes page's content from Sanity (FLU-118), in one
// language: the page's title and intro (the classesPage entry) and every
// class with the fields FLU-119 adds. Fake Sanity answers only (CONTRIBUTING.md).
import { beforeEach, describe, expect, it, vi } from "vitest";
import { cacheLife } from "next/cache";
import { sanityClient } from "./client";
import { getClassesPage } from "./classesPage";

// Fake the connection, so the tests never call the real Sanity database.
vi.mock("./client", () => ({ sanityClient: { fetch: vi.fn() } }));
// Fake Next.js's cache timer, so the tests can check which one is used.
vi.mock("next/cache", () => ({ cacheLife: vi.fn() }));
// Fake 4:5 photo links (image.ts has its own tests): "link to" + the file.
// The Classes page shows its photos in 4:5 boxes, so it asks Sanity for 4:5
// (portraitPhotoUrl), not a square the box would trim again.
vi.mock("./image", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./image")>()),
  portraitPhotoUrl: vi.fn(
    (photo: { asset: { _ref: string } }) => `link to ${photo.asset._ref}`,
  ),
  sharePhotoUrl: vi.fn(
    (photo: { asset: { _ref: string } }) => `share ${photo.asset._ref}`,
  ),
}));

const fetchFromSanity = vi.mocked(sanityClient.fetch);

// A made-up photo with alt text in both languages.
function photo(name: string) {
  return {
    asset: { _ref: `image-${name}-1200x800-jpg` },
    hotspot: { x: 0.5, y: 0.5, width: 1, height: 1 },
    altEn: `TEST EN ALT ${name}`,
    altEs: `TEST ES ALT ${name}`,
  };
}

// One class the way Sanity sends it, with FLU-119's field names.
function sanityClass(name: string, n: number, durationMinutes: number | null) {
  return {
    name,
    categoryEn: `TEST EN CATEGORY ${n}`,
    categoryEs: `TEST ES CATEGORY ${n}`,
    durationMinutes,
    cardTextEn: `TEST EN CARD TEXT ${n}`,
    cardTextEs: `TEST ES CARD TEXT ${n}`,
    descriptionEn: `TEST EN DESCRIPTION ${n}`,
    descriptionEs: `TEST ES DESCRIPTION ${n}`,
    whoForEn: `TEST EN WHO FOR ${n}`,
    whoForEs: `TEST ES WHO FOR ${n}`,
    cardPhoto: photo(`card${n}`),
    sectionPhoto: photo(`section${n}`),
  };
}

// What Sanity sends back for one question that asks for two things at once:
// - page: the one classesPage entry (title and intro, both languages)
// - classes: every class, already sorted by its Order field
const answer = {
  page: {
    titleEn: "TEST EN TITLE",
    titleEs: "TEST ES TITLE",
    introEn: "TEST EN INTRO",
    introEs: "TEST ES INTRO",
  },
  classes: [
    sanityClass("Bike & Beats", 1, 45),
    // No length entered: Sanity sends null.
    sanityClass("Sculpt & Pulse", 2, null),
  ],
};

beforeEach(() => {
  vi.clearAllMocks();
  fetchFromSanity.mockResolvedValue(answer as never);
});

describe("getClassesPage", () => {
  it.each(["en", "es"] as const)(
    "returns the %s title and intro",
    async (locale) => {
      const LANG = locale.toUpperCase();
      expect(await getClassesPage(locale)).toMatchObject({
        title: `TEST ${LANG} TITLE`,
        intro: `TEST ${LANG} INTRO`,
      });
    },
  );

  it.each(["en", "es"] as const)(
    "returns every class in %s, in Sanity's order, with its name untranslated",
    async (locale) => {
      const LANG = locale.toUpperCase();
      const page = await getClassesPage(locale);
      expect(page!.classes.map((c) => c.name)).toEqual([
        "Bike & Beats",
        "Sculpt & Pulse",
      ]);
      expect(page!.classes[0]).toMatchObject({
        category: `TEST ${LANG} CATEGORY 1`,
        cardText: `TEST ${LANG} CARD TEXT 1`,
        description: `TEST ${LANG} DESCRIPTION 1`,
        whoFor: `TEST ${LANG} WHO FOR 1`,
        // The card photo shows square, cut around its hotspot.
        cardPhoto: {
          src: "link to image-card1-1200x800-jpg",
          alt: `TEST ${LANG} ALT card1`,
        },
        sectionPhoto: { alt: `TEST ${LANG} ALT section1` },
      });
      expect(typeof page!.classes[0].sectionPhoto.src).toBe("string");
      expect(page!.classes[0].sectionPhoto.src).not.toBe("");
    },
  );

  // FLU-137: a shared link shows the first class's section photo, with its
  // alt text in this language.
  it.each(["en", "es"] as const)(
    "shares the first class's section photo in %s",
    async (locale) => {
      expect((await getClassesPage(locale))!.shareImage).toEqual({
        src: "share image-section1-1200x800-jpg",
        alt: `TEST ${locale.toUpperCase()} ALT section1`,
      });
    },
  );

  it("shares the first class that's fully filled in", async () => {
    fetchFromSanity.mockResolvedValue({
      ...answer,
      classes: [{ ...answer.classes[0], cardTextEn: null }, answer.classes[1]],
    } as never);
    expect((await getClassesPage("en"))!.shareImage?.src).toBe(
      "share image-section2-1200x800-jpg",
    );
  });

  it("has no share photo when no class is ready", async () => {
    fetchFromSanity.mockResolvedValue({ ...answer, classes: [] } as never);
    expect((await getClassesPage("en"))!.shareImage).toBeUndefined();
  });

  // durationMinutes is optional: the page shows "45 min" only when it's set.
  it("passes the length on when it's set, and leaves it out when it isn't", async () => {
    const page = await getClassesPage("en");
    expect(page!.classes[0].durationMinutes).toBe(45);
    expect(page!.classes[1].durationMinutes).toBeUndefined();
  });

  // A class that's only half filled in (for example, no card text or card
  // photo yet) is left out instead of showing a broken card.
  it.each([
    ["no card text", { cardTextEn: null }],
    ["no card photo", { cardPhoto: null }],
    ["no section photo", { sectionPhoto: null }],
    ["no Who it's for", { whoForEn: "" }],
  ])("leaves out a class with %s", async (_, missing) => {
    fetchFromSanity.mockResolvedValue({
      ...answer,
      classes: [{ ...answer.classes[0], ...missing }, answer.classes[1]],
    } as never);
    const page = await getClassesPage("en");
    expect(page!.classes.map((c) => c.name)).toEqual(["Sculpt & Pulse"]);
  });

  // The page is saved under the id "classesPage" (studio/structure.ts).
  it("asks Sanity for the classesPage entry and the classes sorted by Order", async () => {
    await getClassesPage("en");
    expect(fetchFromSanity).toHaveBeenCalledTimes(1);
    const query = fetchFromSanity.mock.calls[0][0];
    expect(query).toContain('_id == "classesPage"');
    expect(query).toContain('_type == "class"');
    expect(query).toContain("order(order asc)");
  });

  it("returns null while the classesPage entry isn't published", async () => {
    fetchFromSanity.mockResolvedValue({ ...answer, page: null } as never);
    expect(await getClassesPage("en")).toBeNull();
  });

  it("uses Next.js's 'minutes' cache, like the other Sanity content", async () => {
    await getClassesPage("en");
    expect(cacheLife).toHaveBeenCalledWith("minutes");
  });
});
