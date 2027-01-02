// getPricingPage: the Pricing page's content from Sanity (FLU-144), in one
// language, from the pricingPage entry. Fake Sanity answers only
// (CONTRIBUTING.md).
import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { cacheLife } from "next/cache";
import { sanityClient } from "./client";
import { getPricingPage } from "./pricing";

// Fake the connection, so the tests never call the real Sanity database.
vi.mock("./client", () => ({ sanityClient: { fetch: vi.fn() } }));
// Fake Next.js's cache timer, so the tests can check which one is used.
vi.mock("next/cache", () => ({ cacheLife: vi.fn() }));

const fetchFromSanity = vi.mocked(sanityClient.fetch);

function plan(n: number) {
  return {
    _key: `key${n}`,
    nameEn: `TEST EN PACK ${n}`,
    nameEs: `TEST ES PACK ${n}`,
    price: 100 * n,
    descriptionEn: `TEST EN DESCRIPTION ${n}`,
    descriptionEs: `TEST ES DESCRIPTION ${n}`,
    validForEn: `TEST EN VALID ${n}`,
    validForEs: `TEST ES VALID ${n}`,
    buyUrl: `https://fitco.example.com/buy/${n}`,
    highlight: n === 2,
  };
}

// The pricingPage entry the way Sanity sends it.
function answer() {
  return {
    titleEn: "TEST EN TITLE",
    titleEs: "TEST ES TITLE",
    introEn: "TEST EN INTRO",
    introEs: "TEST ES INTRO",
    plans: [plan(1), plan(2)],
  };
}

function sanitySends(value: unknown) {
  fetchFromSanity.mockResolvedValue(value as never);
}

beforeEach(() => {
  fetchFromSanity.mockReset();
  sanitySends(answer());
});

describe("getPricingPage", () => {
  it("returns the title, intro and packs in English for en", async () => {
    expect(await getPricingPage("en")).toEqual({
      title: "TEST EN TITLE",
      intro: "TEST EN INTRO",
      plans: [
        {
          key: "key1",
          name: "TEST EN PACK 1",
          price: 100,
          description: "TEST EN DESCRIPTION 1",
          validFor: "TEST EN VALID 1",
          buyUrl: "https://fitco.example.com/buy/1",
          highlight: false,
        },
        {
          key: "key2",
          name: "TEST EN PACK 2",
          price: 200,
          description: "TEST EN DESCRIPTION 2",
          validFor: "TEST EN VALID 2",
          buyUrl: "https://fitco.example.com/buy/2",
          highlight: true,
        },
      ],
    });
  });

  it("returns the Spanish text for es (prices and links stay the same)", async () => {
    const content = await getPricingPage("es");
    expect(content).toMatchObject({
      title: "TEST ES TITLE",
      intro: "TEST ES INTRO",
    });
    expect(content?.plans[0]).toEqual({
      key: "key1",
      name: "TEST ES PACK 1",
      price: 100,
      description: "TEST ES DESCRIPTION 1",
      validFor: "TEST ES VALID 1",
      buyUrl: "https://fitco.example.com/buy/1",
      highlight: false,
    });
  });

  it("asks Sanity for the pricingPage entry and its packs", async () => {
    await getPricingPage("en");
    const query = fetchFromSanity.mock.calls[0][0] as string;
    expect(query).toContain('_id == "pricingPage"');
    for (const field of [
      "titleEs",
      "introEs",
      "plans[]",
      "_key",
      "nameEs",
      "price",
      "descriptionEs",
      "validForEs",
      "buyUrl",
      "highlight",
    ]) {
      expect(query, field).toContain(field);
    }
  });

  it("uses Next.js's 'minutes' cache (reused for about 1 minute)", async () => {
    await getPricingPage("en");
    expect(cacheLife).toHaveBeenCalledWith("minutes");
  });

  // The page then shows the dictionary's words and a "See prices on Fitco"
  // button instead.
  describe("returns null", () => {
    it("while the pricingPage entry isn't published", async () => {
      sanitySends(null);
      expect(await getPricingPage("en")).toBeNull();
    });

    it.each(["titleEs", "introEs"])(
      "in Spanish while %s is empty, never filling in the English",
      async (field) => {
        sanitySends({ ...answer(), [field]: " " });
        expect(await getPricingPage("es")).toBeNull();
        expect(await getPricingPage("en")).not.toBeNull();
      },
    );

    it("with no pack ready", async () => {
      sanitySends({ ...answer(), plans: [] });
      expect(await getPricingPage("en")).toBeNull();
      sanitySends({ ...answer(), plans: null });
      expect(await getPricingPage("en")).toBeNull();
    });
  });

  // A pack with no name or price is worse than no pack.
  describe("leaves out a pack that isn't filled in", () => {
    it.each([
      ["no name in this language", { nameEs: "" }],
      ["no price", { price: null }],
      ["a price that isn't a number", { price: "250" }],
      ["a price below 0", { price: -1 }],
    ])("%s", async (_name, change) => {
      sanitySends({ ...answer(), plans: [{ ...plan(1), ...change }, plan(3)] });
      const content = await getPricingPage("es");
      expect(content?.plans.map((item) => item.key)).toEqual(["key3"]);
    });
  });

  describe("leaves out what's optional when it's empty", () => {
    it("the description, valid-for line and buy link", async () => {
      sanitySends({
        ...answer(),
        plans: [
          {
            ...plan(1),
            descriptionEs: " ",
            validForEs: null,
            buyUrl: undefined,
            highlight: undefined,
          },
        ],
      });
      const found = (await getPricingPage("es"))!.plans[0];
      expect(found).not.toHaveProperty("description");
      expect(found).not.toHaveProperty("validFor");
      expect(found).not.toHaveProperty("buyUrl");
      // No answer for the switch: off.
      expect(found.highlight).toBe(false);
    });

    // The Studio only takes https://, but a link that slipped through would
    // send visitors somewhere unsafe: the page uses the plans page instead.
    it("a buy link that isn't https://", async () => {
      sanitySends({
        ...answer(),
        plans: [{ ...plan(1), buyUrl: "javascript:alert(1)" }],
      });
      const found = (await getPricingPage("en"))!.plans[0];
      expect(found).not.toHaveProperty("buyUrl");
    });
  });

  // studio/seed/pricingPage.ndjson, the first prices from Fitco (docs/SANITY.md):
  // every pack in it must reach the page in both languages.
  it.each(["en", "es"])(
    "keeps every pack of the seed file in %s",
    async (locale) => {
      const seed = JSON.parse(
        readFileSync("studio/seed/pricingPage.ndjson", "utf8").trim(),
      );
      expect(seed._type).toBe("pricingPage");
      sanitySends(seed);
      const content = await getPricingPage(locale);
      expect(content?.plans).toHaveLength(seed.plans.length);
      for (const found of content!.plans) {
        expect(found.validFor, found.name).toBeTruthy();
      }
    },
  );
});
