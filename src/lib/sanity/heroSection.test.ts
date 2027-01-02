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
  motto1En: "TEST EN MOTTO 1",
  motto2En: "TEST EN MOTTO 2",
  hookEn: "TEST EN HOOK",
  titleEn: "TEST EN TITLE",
  bodyEn: "TEST EN BODY",
  bookEn: "TEST EN BOOK",
  pricesEn: "TEST EN PRICES",
  motto1Es: "TEST ES MOTTO 1",
  motto2Es: "TEST ES MOTTO 2",
  hookEs: "TEST ES HOOK",
  titleEs: "TEST ES TITLE",
  bodyEs: "TEST ES BODY",
  bookEs: "TEST ES BOOK",
  pricesEs: "TEST ES PRICES",
};

beforeEach(() => {
  fetchFromSanity.mockReset();
  fetchFromSanity.mockResolvedValue(entry as never);
});

describe("getHeroSection", () => {
  it("returns the English words for en", async () => {
    expect(await getHeroSection("en")).toEqual({
      motto: ["TEST EN MOTTO 1", "TEST EN MOTTO 2"],
      hook: "TEST EN HOOK",
      title: "TEST EN TITLE",
      body: "TEST EN BODY",
      book: "TEST EN BOOK",
      prices: "TEST EN PRICES",
    });
  });

  it("returns the Spanish words for es", async () => {
    expect(await getHeroSection("es")).toEqual({
      motto: ["TEST ES MOTTO 1", "TEST ES MOTTO 2"],
      hook: "TEST ES HOOK",
      title: "TEST ES TITLE",
      body: "TEST ES BODY",
      book: "TEST ES BOOK",
      prices: "TEST ES PRICES",
    });
  });

  it("asks Sanity for the one heroSection entry and its fourteen fields", async () => {
    await getHeroSection("en");
    const query = fetchFromSanity.mock.calls[0][0] as string;
    expect(query).toContain('_id == "heroSection"');
    for (const field of Object.keys(entry)) expect(query).toContain(field);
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
