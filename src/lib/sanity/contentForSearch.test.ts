import { beforeEach, describe, expect, it, vi } from "vitest";
import { sanityClient } from "./client";
import { getContentForSearch } from "./contentForSearch";

// Fake the connection, so the tests never call the real Sanity database.
// withConfig gives back the same fake, so fetch can be checked after it.
vi.mock("./client", () => {
  const sanityClient = { fetch: vi.fn(), withConfig: vi.fn() };
  sanityClient.withConfig.mockReturnValue(sanityClient);
  return { sanityClient };
});
const fetchFromSanity = vi.mocked(sanityClient.fetch);

beforeEach(() => {
  fetchFromSanity.mockReset();
  fetchFromSanity.mockResolvedValue({ faqs: [] } as never);
});

describe("getContentForSearch", () => {
  it("returns what Sanity sends", async () => {
    expect(await getContentForSearch()).toEqual({ faqs: [] });
  });

  it("asks for every content type the chat can answer from", async () => {
    await getContentForSearch();
    const query = fetchFromSanity.mock.calls[0][0];
    for (const entry of [
      '_type == "faq"',
      '_type == "class"',
      '_type == "coach"',
      '_id == "studioDetails"',
      '_id == "aboutSection"',
      '_id == "classesSection"',
      '_id == "coachesSection"',
    ]) {
      expect(query).toContain(entry);
    }
  });

  // Placeholder policies would be quoted to visitors as real ones.
  it("leaves out Policies and Privacy", async () => {
    await getContentForSearch();
    expect(fetchFromSanity.mock.calls[0][0]).not.toMatch(/polic|privacy/i);
  });

  // The CDN copy can be a little old; the loader wants what was just published.
  it("reads straight from Sanity, not from its CDN copy", async () => {
    await getContentForSearch();
    expect(sanityClient.withConfig).toHaveBeenCalledWith({ useCdn: false });
  });
});
