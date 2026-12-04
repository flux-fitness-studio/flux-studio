import { beforeEach, describe, expect, it, vi } from "vitest";
import { cacheLife } from "next/cache";
import { sanityClient } from "./client";
import { getAbout } from "./about";

// Fake the connection, so the tests never call the real Sanity database.
vi.mock("./client", () => ({ sanityClient: { fetch: vi.fn() } }));
// Fake Next.js's cache timer, so the tests can check which one getAbout picks.
vi.mock("next/cache", () => ({ cacheLife: vi.fn() }));
// Fake photo links (image.ts has its own tests): "link to" + the photo's file.
vi.mock("./image", () => ({
  squarePhotoUrl: vi.fn(
    (photo: { asset: { _ref: string } }) => `link to ${photo.asset._ref}`,
  ),
}));

const fetchFromSanity = vi.mocked(sanityClient.fetch);

// The About entry the way Sanity sends it: both languages, and the photos in
// the order the owner dragged them into.
const entry = {
  titleEn: "We are Flux",
  introEn: "A studio in Puerto Escondido.",
  titleEs: "Somos Flux",
  introEs: "Un estudio en Puerto Escondido.",
  photos: [
    {
      asset: { _ref: "image-first-1080x1350-jpg" },
      altEn: "The studio sign",
      altEs: "El letrero del estudio",
    },
    {
      asset: { _ref: "image-second-3333x5000-jpg" },
      altEn: "The workout floor",
      altEs: "La sala de entrenamiento",
    },
  ],
};

beforeEach(() => {
  vi.clearAllMocks();
  fetchFromSanity.mockResolvedValue(entry as never);
});

describe("getAbout", () => {
  it("returns the English title and intro for en", async () => {
    expect(await getAbout("en")).toMatchObject({
      title: "We are Flux",
      intro: "A studio in Puerto Escondido.",
    });
  });

  it("returns the Spanish title and intro for es", async () => {
    expect(await getAbout("es")).toMatchObject({
      title: "Somos Flux",
      intro: "Un estudio en Puerto Escondido.",
    });
  });

  it("returns each photo, in order, with its link and English alt text for en", async () => {
    expect((await getAbout("en"))?.photos).toEqual([
      { src: "link to image-first-1080x1350-jpg", alt: "The studio sign" },
      { src: "link to image-second-3333x5000-jpg", alt: "The workout floor" },
    ]);
  });

  it("gives the photos Spanish alt text for es", async () => {
    expect((await getAbout("es"))?.photos.map((photo) => photo.alt)).toEqual([
      "El letrero del estudio",
      "La sala de entrenamiento",
    ]);
  });

  // The About section has one entry, saved under the id "aboutSection"
  // (studio/structure.ts).
  it("asks Sanity for the one About entry", async () => {
    await getAbout("en");
    expect(fetchFromSanity.mock.calls[0][0]).toContain('_id == "aboutSection"');
  });

  it("returns null when the About entry isn't published yet", async () => {
    fetchFromSanity.mockResolvedValue(null as never);
    expect(await getAbout("en")).toBeNull();
  });

  it("uses Next.js's 'minutes' cache (reused for about 1 minute)", async () => {
    await getAbout("en");
    expect(cacheLife).toHaveBeenCalledWith("minutes");
  });
});
