import { beforeEach, describe, expect, it, vi } from "vitest";
import { sanityClient } from "./client";
import {
  CHAT_CONTENT,
  getContentFingerprint,
  getContentForSearch,
} from "./contentForSearch";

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

  // So the chat can say who the head coach is (coachToChunks).
  it("asks for each coach's Head coach switch", async () => {
    await getContentForSearch();
    const query = fetchFromSanity.mock.calls[0][0];
    expect(query).toMatch(/_type == "coach"[^{]*\{[^}]*headCoach/);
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

describe("CHAT_CONTENT", () => {
  // The content query and the fingerprint must cover the same entries.
  it("lists every type and single entry the content query asks for", async () => {
    await getContentForSearch();
    const query = fetchFromSanity.mock.calls[0][0];
    for (const type of CHAT_CONTENT.types) {
      expect(query).toContain(`_type == "${type}"`);
    }
    for (const id of CHAT_CONTENT.ids) {
      expect(query).toContain(`_id == "${id}"`);
    }
  });
});

// FLU-88: the loader compares this before and after a load.
describe("getContentFingerprint", () => {
  it("joins each entry's ID and revision, in the order Sanity sends them", async () => {
    fetchFromSanity.mockResolvedValue([
      { _id: "aboutSection", _rev: "a1" },
      { _id: "faq-1", _rev: "f1" },
    ] as never);
    expect(await getContentFingerprint()).toBe("aboutSection:a1,faq-1:f1");
  });

  it("asks for the same entries as the content query, sorted by ID", async () => {
    fetchFromSanity.mockResolvedValue([] as never);
    await getContentFingerprint();
    const [query, params] = fetchFromSanity.mock.calls[0] as unknown as [
      string,
      { types: string[]; ids: string[] },
    ];
    expect(query).toContain("_type in $types || _id in $ids");
    expect(query).toContain("order(_id)");
    expect(query).toContain("_rev");
    expect(params).toEqual({
      types: [...CHAT_CONTENT.types],
      ids: [...CHAT_CONTENT.ids],
    });
  });

  it("reads straight from Sanity, not from its CDN copy", async () => {
    fetchFromSanity.mockResolvedValue([] as never);
    await getContentFingerprint();
    expect(sanityClient.withConfig).toHaveBeenCalledWith({ useCdn: false });
  });
});
