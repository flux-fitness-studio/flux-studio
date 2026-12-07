import { beforeEach, describe, expect, it, vi } from "vitest";
import { cacheLife } from "next/cache";
import { sanityClient } from "./client";
import { getClasses } from "./classes";

// Fake the connection, so the tests never call the real Sanity database.
vi.mock("./client", () => ({ sanityClient: { fetch: vi.fn() } }));
// Fake Next.js's cache timer, so the tests can check which one getClasses picks.
vi.mock("next/cache", () => ({ cacheLife: vi.fn() }));
// Fake photo links (image.ts has its own tests): "link to" + the photo's file.
vi.mock("./image", () => ({
  squarePhotoUrl: vi.fn(
    (photo: { asset: { _ref: string } }) => `link to ${photo.asset._ref}`,
  ),
}));

const fetchFromSanity = vi.mocked(sanityClient.fetch);

// A made-up photo with alt text in both languages.
function photo(file: string, altEn: string, altEs: string) {
  return { asset: { _ref: file }, altEn, altEs };
}

// What Sanity sends back for one question that asks for two things at once:
// - section: the one Classes section heading, in both languages
// - classes: every class, already sorted by its Order field, with 1–2 photos
const answer = {
  section: {
    titleEn: "Our classes",
    introEn: "Built around the beat.",
    titleEs: "Nuestras clases",
    introEs: "Construidas al ritmo.",
  },
  classes: [
    {
      name: "Bike & Beats",
      photos: [
        photo("bike-1", "A rider on a bike", "Una ciclista en la bici"),
        photo("bike-2", "A rider in blue light", "Una ciclista con luz azul"),
      ],
    },
    {
      name: "Sculpt & Pulse",
      photos: [photo("sculpt-1", "A Pilates V-sit", "Una V de Pilates")],
    },
  ],
};

beforeEach(() => {
  vi.clearAllMocks();
  fetchFromSanity.mockResolvedValue(answer as never);
});

describe("getClasses", () => {
  it("returns the English title and intro for en", async () => {
    expect(await getClasses("en")).toMatchObject({
      title: "Our classes",
      intro: "Built around the beat.",
    });
  });

  it("returns the Spanish title and intro for es", async () => {
    expect(await getClasses("es")).toMatchObject({
      title: "Nuestras clases",
      intro: "Construidas al ritmo.",
    });
  });

  // Each photo is its own card. First every class's first photo, then every
  // class's second photo, so the same class never shows twice in a row.
  it("makes one card per photo, first photos first, with English alt text for en", async () => {
    expect((await getClasses("en"))?.cards).toEqual([
      { name: "Bike & Beats", src: "link to bike-1", alt: "A rider on a bike" },
      {
        name: "Sculpt & Pulse",
        src: "link to sculpt-1",
        alt: "A Pilates V-sit",
      },
      {
        name: "Bike & Beats",
        src: "link to bike-2",
        alt: "A rider in blue light",
      },
    ]);
  });

  // Only the alt text changes language. Class names are never translated.
  it("gives the photos Spanish alt text for es, and keeps class names as they are", async () => {
    expect((await getClasses("es"))?.cards).toEqual([
      {
        name: "Bike & Beats",
        src: "link to bike-1",
        alt: "Una ciclista en la bici",
      },
      {
        name: "Sculpt & Pulse",
        src: "link to sculpt-1",
        alt: "Una V de Pilates",
      },
      {
        name: "Bike & Beats",
        src: "link to bike-2",
        alt: "Una ciclista con luz azul",
      },
    ]);
  });

  // The heading is saved under the id "classesSection" (studio/structure.ts).
  it("asks Sanity for the section heading and the classes sorted by Order", async () => {
    await getClasses("en");
    const query = fetchFromSanity.mock.calls[0][0];
    expect(query).toContain('_id == "classesSection"');
    expect(query).toContain('_type == "class"');
    expect(query).toContain("order(order asc)");
  });

  it("returns null when the section heading isn't published yet", async () => {
    fetchFromSanity.mockResolvedValue({ ...answer, section: null } as never);
    expect(await getClasses("en")).toBeNull();
  });

  it("uses Next.js's 'minutes' cache (reused for about 1 minute)", async () => {
    await getClasses("en");
    expect(cacheLife).toHaveBeenCalledWith("minutes");
  });
});
