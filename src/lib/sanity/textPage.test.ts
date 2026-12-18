import { beforeEach, describe, expect, it, vi } from "vitest";
import { cacheLife } from "next/cache";
import { sanityClient } from "./client";
import { getTextPage } from "./textPage";

// Fake the connection, so the tests never call the real Sanity database.
vi.mock("./client", () => ({ sanityClient: { fetch: vi.fn() } }));
// Fake Next.js's cache timer, so the tests can check which one is picked.
vi.mock("next/cache", () => ({ cacheLife: vi.fn() }));

const fetchFromSanity = vi.mocked(sanityClient.fetch);

// A Privacy or Policies entry the way Sanity sends it: both languages, and
// one date (FLU-105, studio/schemaTypes/privacyPage.ts).
const entry = {
  titleEn: "TEST EN TITLE",
  titleEs: "TEST ES TITLE",
  bodyEn: [{ _type: "block", _key: "a", children: [] }],
  bodyEs: [{ _type: "block", _key: "b", children: [] }],
  lastUpdated: "2026-12-17",
};

beforeEach(() => {
  vi.clearAllMocks();
  fetchFromSanity.mockResolvedValue(entry as never);
});

describe("getTextPage", () => {
  it("returns the English title and text for en, with the date", async () => {
    expect(await getTextPage("privacyPage", "en")).toEqual({
      title: "TEST EN TITLE",
      body: entry.bodyEn,
      lastUpdated: "2026-12-17",
    });
  });

  it("returns the Spanish title and text for es, with the same date", async () => {
    expect(await getTextPage("policiesPage", "es")).toEqual({
      title: "TEST ES TITLE",
      body: entry.bodyEs,
      lastUpdated: "2026-12-17",
    });
  });

  // Each page has one entry, saved under its own id (studio/structure.ts).
  it.each(["privacyPage", "policiesPage"] as const)(
    "asks Sanity for the one %s entry",
    async (id) => {
      await getTextPage(id, "en");
      const [query, params] = fetchFromSanity.mock.calls[0];
      expect(query).toContain("_id == $id");
      expect(params).toEqual({ id });
    },
  );

  it("returns null when the entry isn't published yet", async () => {
    fetchFromSanity.mockResolvedValue(null as never);
    expect(await getTextPage("privacyPage", "en")).toBeNull();
  });

  it("uses Next.js's 'minutes' cache (reused for about 1 minute)", async () => {
    await getTextPage("privacyPage", "en");
    expect(cacheLife).toHaveBeenCalledWith("minutes");
  });

  // The Studio requires every field (FLU-105), but text can reach Sanity
  // without the Studio. A broken entry gives null ("page not found"), never
  // a crash or a page with a blank title or no text.
  describe("a published entry with a missing or broken field", () => {
    const broken = [
      ["no title", { titleEn: undefined, titleEs: undefined }],
      ["an empty title", { titleEn: "", titleEs: "" }],
      ["a title of only spaces", { titleEn: "   ", titleEs: "   " }],
      ["no text", { bodyEn: undefined, bodyEs: undefined }],
      ["text with no blocks", { bodyEn: [], bodyEs: [] }],
      ["no date", { lastUpdated: undefined }],
      ["an empty date", { lastUpdated: "" }],
      ["a date that isn't a date", { lastUpdated: "TEST NOT A DATE" }],
      ["a day that doesn't exist", { lastUpdated: "2026-02-30" }],
    ] as const;

    it.each(
      broken.flatMap(([what, fields]) =>
        (["en", "es"] as const).map(
          (locale) => [what, locale, fields] as const,
        ),
      ),
    )("returns null for %s (%s)", async (_what, locale, fields) => {
      fetchFromSanity.mockResolvedValue({ ...entry, ...fields } as never);
      expect(await getTextPage("privacyPage", locale)).toBeNull();
    });

    // Only the asked-for language has to be complete: a gap in the Spanish
    // doesn't take down the English page.
    it("still returns the English page when only the Spanish is missing", async () => {
      fetchFromSanity.mockResolvedValue({
        ...entry,
        titleEs: undefined,
        bodyEs: [],
      } as never);
      expect(await getTextPage("privacyPage", "en")).toEqual({
        title: "TEST EN TITLE",
        body: entry.bodyEn,
        lastUpdated: "2026-12-17",
      });
    });
  });
});
