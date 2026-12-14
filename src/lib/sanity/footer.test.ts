import { beforeEach, describe, expect, it, vi } from "vitest";
import { cacheLife } from "next/cache";
import { sanityClient } from "./client";
import { getFooter } from "./footer";

// Fake the connection, so the tests never call the real Sanity database.
vi.mock("./client", () => ({ sanityClient: { fetch: vi.fn() } }));
// Fake Next.js's cache timer, so the tests can check which one is picked.
vi.mock("next/cache", () => ({ cacheLife: vi.fn() }));

const fetchFromSanity = vi.mocked(sanityClient.fetch);

// The Footer entry the way Sanity sends it: both languages.
const entry = {
  descriptionEn: "A studio in La Punta.",
  descriptionEs: "Un estudio en La Punta.",
};

beforeEach(() => {
  vi.clearAllMocks();
  fetchFromSanity.mockResolvedValue(entry as never);
});

describe("getFooter", () => {
  it("returns the English description for en", async () => {
    expect(await getFooter("en")).toEqual({
      description: "A studio in La Punta.",
    });
  });

  it("returns the Spanish description for es", async () => {
    expect(await getFooter("es")).toEqual({
      description: "Un estudio en La Punta.",
    });
  });

  // The Footer has one entry, saved under the id "footer"
  // (studio/structure.ts).
  it("asks Sanity for the one Footer entry", async () => {
    await getFooter("en");
    expect(fetchFromSanity.mock.calls[0][0]).toContain('_id == "footer"');
  });

  it("returns null when the Footer entry isn't published yet", async () => {
    fetchFromSanity.mockResolvedValue(null as never);
    expect(await getFooter("en")).toBeNull();
  });

  it("uses Next.js's 'minutes' cache (reused for about 1 minute)", async () => {
    await getFooter("en");
    expect(cacheLife).toHaveBeenCalledWith("minutes");
  });
});
