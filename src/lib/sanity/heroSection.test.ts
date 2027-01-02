// getHeroSection: the hero's words from Sanity (FLU-141), in one language.
// Fake Sanity answers only (CONTRIBUTING.md).
import { beforeEach, describe, expect, it, vi } from "vitest";
import { cacheLife } from "next/cache";
import { sanityClient } from "./client";
import { getHeroSection } from "./heroSection";

// Fake the connection, so the tests never call the real Sanity database.
vi.mock("./client", () => ({ sanityClient: { fetch: vi.fn() } }));
// Fake Next.js's cache timer, so the tests can check which one is used.
vi.mock("next/cache", () => ({ cacheLife: vi.fn() }));

const fetchFromSanity = vi.mocked(sanityClient.fetch);

// The heroSection entry the way Sanity sends it.
const entry = {
  titleEn: "TEST EN TITLE",
  buttonEn: "TEST EN BUTTON",
  titleEs: "TEST ES TITLE",
  buttonEs: "TEST ES BUTTON",
};

beforeEach(() => {
  fetchFromSanity.mockReset();
  fetchFromSanity.mockResolvedValue(entry as never);
});

describe("getHeroSection", () => {
  it("returns the English words for en", async () => {
    expect(await getHeroSection("en")).toEqual({
      title: "TEST EN TITLE",
      book: "TEST EN BUTTON",
    });
  });

  it("returns the Spanish words for es", async () => {
    expect(await getHeroSection("es")).toEqual({
      title: "TEST ES TITLE",
      book: "TEST ES BUTTON",
    });
  });

  it("asks Sanity for the one heroSection entry and its four fields", async () => {
    await getHeroSection("en");
    const query = fetchFromSanity.mock.calls[0][0] as string;
    expect(query).toContain('_id == "heroSection"');
    for (const field of Object.keys(entry)) expect(query).toContain(field);
    for (const gone of ["eyebrow", "body"]) expect(query).not.toContain(gone);
  });

  // Until the entry is published, the page uses the dictionary's words.
  it("returns null when the entry isn't published", async () => {
    fetchFromSanity.mockResolvedValue(null as never);
    expect(await getHeroSection("en")).toBeNull();
  });

  it("is saved for a few minutes, like the other sections", async () => {
    await getHeroSection("en");
    expect(cacheLife).toHaveBeenCalledWith("minutes");
  });
});
