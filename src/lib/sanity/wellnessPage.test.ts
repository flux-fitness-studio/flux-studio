// getWellnessPage: the Wellness page's content from Sanity (FLU-130), in one
// language, from the wellnessPage entry (fields in FLU-129). Fake Sanity
// answers only (CONTRIBUTING.md).
import { beforeEach, describe, expect, it, vi } from "vitest";
import { cacheLife } from "next/cache";
import { sanityClient } from "./client";
import { getWellnessPage } from "./wellnessPage";

// Fake the connection, so the tests never call the real Sanity database.
vi.mock("./client", () => ({ sanityClient: { fetch: vi.fn() } }));
// Fake Next.js's cache timer, so the tests can check which one is used.
vi.mock("next/cache", () => ({ cacheLife: vi.fn() }));
// Fake photo links (image.ts has its own tests): the shape + the file.
vi.mock("./image", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./image")>()),
  portraitPhotoUrl: vi.fn(
    (photo: { asset: { _ref: string } }) => `4:5 ${photo.asset._ref}`,
  ),
  sharePhotoUrl: vi.fn(
    (photo: { asset: { _ref: string } }) => `share ${photo.asset._ref}`,
  ),
}));

const fetchFromSanity = vi.mocked(sanityClient.fetch);

function photo(name: string) {
  return {
    asset: { _ref: `image-${name}-1200x1600-jpg` },
    hotspot: { x: 0.5, y: 0.4, width: 0.3, height: 0.3 },
    altEn: `TEST EN ALT ${name}`,
    altEs: `TEST ES ALT ${name}`,
  };
}

function treatment(n: number, titleEn = `TEST EN TREATMENT ${n}`) {
  return {
    _key: `key${n}`,
    titleEn,
    titleEs: `TEST ES TREATMENT ${n}`,
    textEn: `TEST EN TEXT ${n}`,
    textEs: `TEST ES TEXT ${n}`,
    photo: photo(`treatment${n}`),
  };
}

const partner = {
  name: "TEST PARTNER",
  labelEn: "TEST EN PARTNER LABEL",
  labelEs: "TEST ES PARTNER LABEL",
  quoteEn: "TEST EN PARTNER QUOTE",
  quoteEs: "TEST ES PARTNER QUOTE",
  credit: "TEST CREDIT, BSc.",
  whatsapp: "+1 111 222 3333",
  instagramUrl: "https://www.instagram.com/test_partner",
};

// The wellnessPage entry the way Sanity sends it, with FLU-129's field names.
function answer() {
  return {
    titleEn: "TEST EN TITLE",
    titleEs: "TEST ES TITLE",
    introEn: "TEST EN INTRO",
    introEs: "TEST ES INTRO",
    heroPhoto: photo("hero"),
    quoteEn: "TEST EN QUOTE",
    quoteEs: "TEST ES QUOTE",
    sections: [treatment(1), { ...treatment(2), partner }],
    closingTitleEn: "TEST EN CLOSING TITLE",
    closingTitleEs: "TEST ES CLOSING TITLE",
    closingTextEn: "TEST EN CLOSING TEXT",
    closingTextEs: "TEST ES CLOSING TEXT",
    freshaUrl: "https://www.fresha.com/test",
    whatsapp: "+52 111 222 3333",
    seoTitleEn: "TEST EN SEO TITLE",
    seoTitleEs: "TEST ES SEO TITLE",
    seoDescriptionEn: "TEST EN SEO DESCRIPTION",
    seoDescriptionEs: "TEST ES SEO DESCRIPTION",
  };
}

function sanitySends(value: unknown) {
  fetchFromSanity.mockResolvedValue(value as never);
}

beforeEach(() => {
  fetchFromSanity.mockReset();
  sanitySends(answer());
});

describe("getWellnessPage", () => {
  it("returns the whole page in English for en", async () => {
    expect(await getWellnessPage("en")).toEqual({
      title: "TEST EN TITLE",
      intro: "TEST EN INTRO",
      heroPhoto: {
        src: "4:5 image-hero-1200x1600-jpg",
        alt: "TEST EN ALT hero",
      },
      shareImage: {
        src: "share image-hero-1200x1600-jpg",
        alt: "TEST EN ALT hero",
      },
      quote: "TEST EN QUOTE",
      treatments: [
        {
          key: "key1",
          englishTitle: "TEST EN TREATMENT 1",
          title: "TEST EN TREATMENT 1",
          text: "TEST EN TEXT 1",
          photo: {
            src: "4:5 image-treatment1-1200x1600-jpg",
            alt: "TEST EN ALT treatment1",
          },
        },
        {
          key: "key2",
          englishTitle: "TEST EN TREATMENT 2",
          title: "TEST EN TREATMENT 2",
          text: "TEST EN TEXT 2",
          photo: {
            src: "4:5 image-treatment2-1200x1600-jpg",
            alt: "TEST EN ALT treatment2",
          },
          partner: {
            name: "TEST PARTNER",
            label: "TEST EN PARTNER LABEL",
            quote: "TEST EN PARTNER QUOTE",
            credit: "TEST CREDIT, BSc.",
            whatsappUrl: "https://wa.me/11112223333",
            instagramUrl: "https://www.instagram.com/test_partner",
          },
        },
      ],
      closingTitle: "TEST EN CLOSING TITLE",
      closingText: "TEST EN CLOSING TEXT",
      freshaUrl: "https://www.fresha.com/test",
      whatsappUrl: "https://wa.me/521112223333",
      seoTitle: "TEST EN SEO TITLE",
      seoDescription: "TEST EN SEO DESCRIPTION",
    });
  });

  // Names, links and the English title (for the Book labels) stay as they
  // are; everything else is Spanish.
  it("returns the Spanish text and alt text for es", async () => {
    const content = await getWellnessPage("es");
    expect(content).toMatchObject({
      title: "TEST ES TITLE",
      intro: "TEST ES INTRO",
      heroPhoto: { alt: "TEST ES ALT hero" },
      shareImage: { alt: "TEST ES ALT hero" },
      quote: "TEST ES QUOTE",
      closingTitle: "TEST ES CLOSING TITLE",
      closingText: "TEST ES CLOSING TEXT",
      seoTitle: "TEST ES SEO TITLE",
      seoDescription: "TEST ES SEO DESCRIPTION",
    });
    expect(content?.treatments[1]).toMatchObject({
      englishTitle: "TEST EN TREATMENT 2",
      title: "TEST ES TREATMENT 2",
      text: "TEST ES TEXT 2",
      photo: { alt: "TEST ES ALT treatment2" },
      partner: {
        name: "TEST PARTNER",
        label: "TEST ES PARTNER LABEL",
        quote: "TEST ES PARTNER QUOTE",
      },
    });
  });

  it("asks Sanity for the wellnessPage entry with FLU-129's fields", async () => {
    await getWellnessPage("en");
    const query = fetchFromSanity.mock.calls[0][0] as string;
    expect(query).toContain('_id == "wellnessPage"');
    for (const field of [
      "heroPhoto",
      "hotspot",
      "quoteEn",
      "sections[]",
      "_key",
      "partner",
      "credit",
      "closingTitleEs",
      "closingTextEs",
      "freshaUrl",
      "whatsapp",
      "instagramUrl",
      "seoTitleEs",
      "seoDescriptionEs",
    ]) {
      expect(query, field).toContain(field);
    }
  });

  // Feral Flow's own Instagram is in the Studio, but not on the page (the
  // ticket and mock-up only show Synergy's), so it isn't asked for or given.
  it("doesn't ask for or give Feral Flow's own Instagram, only the partner's", async () => {
    sanitySends({
      ...answer(),
      instagramUrl: "https://www.instagram.com/test_feral",
    });
    const content = await getWellnessPage("en");
    expect(content).not.toHaveProperty("instagramUrl");
    const query = fetchFromSanity.mock.calls[0][0] as string;
    const outsidePartner = query.replace(/partner \{[^}]*\}/, "");
    expect(outsidePartner).not.toContain("instagramUrl");
    expect(query).toMatch(/partner \{[^}]*instagramUrl[^}]*\}/);
  });

  it("uses Next.js's 'minutes' cache (reused for about 1 minute)", async () => {
    await getWellnessPage("en");
    expect(cacheLife).toHaveBeenCalledWith("minutes");
  });

  // Nothing published, or not ready in this language: the page is "not
  // found" and the Header has no Wellness link.
  describe("returns null", () => {
    it("while the wellnessPage entry isn't published", async () => {
      sanitySends(null);
      expect(await getWellnessPage("en")).toBeNull();
    });

    it.each([
      "titleEs",
      "introEs",
      "quoteEs",
      "closingTitleEs",
      "closingTextEs",
      "seoTitleEs",
      "seoDescriptionEs",
    ])(
      "in Spanish while %s is empty, never filling in the English",
      async (field) => {
        sanitySends({ ...answer(), [field]: " " });
        expect(await getWellnessPage("es")).toBeNull();
        expect(await getWellnessPage("en")).not.toBeNull();
      },
    );

    it.each(["freshaUrl", "whatsapp"])("without %s", async (field) => {
      sanitySends({ ...answer(), [field]: null });
      expect(await getWellnessPage("en")).toBeNull();
    });

    it("without a hero photo, or its alt text in this language", async () => {
      sanitySends({
        ...answer(),
        heroPhoto: { ...photo("hero"), asset: null },
      });
      expect(await getWellnessPage("en")).toBeNull();
      sanitySends({ ...answer(), heroPhoto: { ...photo("hero"), altEs: "" } });
      expect(await getWellnessPage("es")).toBeNull();
      expect(await getWellnessPage("en")).not.toBeNull();
    });

    it("with no treatment ready", async () => {
      sanitySends({ ...answer(), sections: [] });
      expect(await getWellnessPage("en")).toBeNull();
      sanitySends({ ...answer(), sections: null });
      expect(await getWellnessPage("en")).toBeNull();
    });
  });

  // A broken section is worse than no section.
  describe("leaves out a treatment that isn't filled in", () => {
    it.each([
      ["no Spanish heading", { titleEs: "" }],
      ["no Spanish paragraph", { textEs: null }],
      ["no English heading (it picks the Book label)", { titleEn: "" }],
      ["no photo", { photo: null }],
      ["no Spanish alt text", { photo: { ...photo("x"), altEs: " " } }],
    ])("%s", async (_name, change) => {
      sanitySends({
        ...answer(),
        sections: [{ ...treatment(1), ...change }, treatment(3)],
      });
      const content = await getWellnessPage("es");
      expect(content?.treatments.map((item) => item.key)).toEqual(["key3"]);
    });

    // Its buttons must never fall back to Feral Flow's contacts.
    it.each([
      ["no name", { name: "" }],
      ["no label in this language", { labelEs: null }],
      ["no WhatsApp", { whatsapp: " " }],
    ])("a partner with %s", async (_name, change) => {
      sanitySends({
        ...answer(),
        sections: [
          treatment(1),
          { ...treatment(2), partner: { ...partner, ...change } },
        ],
      });
      const content = await getWellnessPage("es");
      expect(content?.treatments.map((item) => item.key)).toEqual(["key1"]);
    });
  });

  describe("leaves out what's optional when it's empty", () => {
    it("a partner's quote (in this language), credit and Instagram", async () => {
      sanitySends({
        ...answer(),
        sections: [
          {
            ...treatment(2),
            partner: {
              ...partner,
              quoteEs: "",
              credit: null,
              instagramUrl: null,
            },
          },
        ],
      });
      const content = await getWellnessPage("es");
      const found = content!.treatments[0].partner!;
      expect(found).not.toHaveProperty("quote");
      expect(found).not.toHaveProperty("credit");
      expect(found).not.toHaveProperty("instagramUrl");
      expect(found.whatsappUrl).toBe("https://wa.me/11112223333");
    });

    it("the partner on a treatment without one", async () => {
      const content = await getWellnessPage("en");
      expect(content!.treatments[0]).not.toHaveProperty("partner");
    });
  });
});
