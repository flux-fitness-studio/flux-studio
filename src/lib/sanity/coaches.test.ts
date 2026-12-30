import { beforeEach, describe, expect, it, vi } from "vitest";
import { cacheLife } from "next/cache";
import { sanityClient } from "./client";
import { getCoaches } from "./coaches";

// Fake the connection, so the tests never call the real Sanity database.
vi.mock("./client", () => ({ sanityClient: { fetch: vi.fn() } }));
// Fake Next.js's cache timer, so the tests can check which one getCoaches picks.
vi.mock("next/cache", () => ({ cacheLife: vi.fn() }));
// Fake photo links (image.ts has its own tests): "link to" + the photo's file.
vi.mock("./image", () => ({
  squarePhotoUrl: vi.fn(
    (photo: { asset: { _ref: string } }) => `link to ${photo.asset._ref}`,
  ),
}));

const fetchFromSanity = vi.mocked(sanityClient.fetch);

// What Sanity sends back for one question that asks for two things at once:
// - section: the one Coaches section heading, in both languages
// - coaches: every coach, already sorted by their Order field
// Made-up coaches: the real 12 are in the Studio.
const answer = {
  section: {
    titleEn: "Meet the team",
    introEn: "Our coaches teach in Spanish and English.",
    titleEs: "Conoce al equipo",
    introEs: "Nuestros coaches enseñan en español e inglés.",
  },
  coaches: [
    {
      name: "Ana",
      portrait: {
        asset: { _ref: "image-ana-1080x1350-jpg" },
        altEn: "Ana, black-and-white portrait",
        altEs: "Ana, retrato en blanco y negro",
      },
      classes: ["Bike & Beats", "Sculpt & Pulse"],
    },
    {
      name: "Leo",
      portrait: {
        asset: { _ref: "image-leo-2000x3000-jpg" },
        altEn: "Leo, black-and-white portrait",
        altEs: "Leo, retrato en blanco y negro",
      },
      classes: ["Strength & Tempo"],
    },
  ],
};

beforeEach(() => {
  vi.clearAllMocks();
  fetchFromSanity.mockResolvedValue(answer as never);
});

describe("getCoaches", () => {
  it("returns the English title and intro for en", async () => {
    expect(await getCoaches("en")).toMatchObject({
      title: "Meet the team",
      intro: "Our coaches teach in Spanish and English.",
    });
  });

  it("returns the Spanish title and intro for es", async () => {
    expect(await getCoaches("es")).toMatchObject({
      title: "Conoce al equipo",
      intro: "Nuestros coaches enseñan en español e inglés.",
    });
  });

  it("returns each coach, in order, with name, photo link, English alt text and classes for en", async () => {
    expect((await getCoaches("en"))?.coaches).toEqual([
      {
        name: "Ana",
        src: "link to image-ana-1080x1350-jpg",
        alt: "Ana, black-and-white portrait",
        classes: ["Bike & Beats", "Sculpt & Pulse"],
        headCoach: false,
      },
      {
        name: "Leo",
        src: "link to image-leo-2000x3000-jpg",
        alt: "Leo, black-and-white portrait",
        classes: ["Strength & Tempo"],
        headCoach: false,
      },
    ]);
  });

  // Only the alt text changes language. Names and class names are never
  // translated.
  it("gives the portraits Spanish alt text for es, and keeps names and classes as they are", async () => {
    expect((await getCoaches("es"))?.coaches).toEqual([
      {
        name: "Ana",
        src: "link to image-ana-1080x1350-jpg",
        alt: "Ana, retrato en blanco y negro",
        classes: ["Bike & Beats", "Sculpt & Pulse"],
        headCoach: false,
      },
      {
        name: "Leo",
        src: "link to image-leo-2000x3000-jpg",
        alt: "Leo, retrato en blanco y negro",
        classes: ["Strength & Tempo"],
        headCoach: false,
      },
    ]);
  });

  // The heading is saved under the id "coachesSection" (studio/structure.ts).
  // The coaches are sorted by Sanity, so the query must ask for that order:
  // the head coach first, then Order (coachOrder.ts, shared with the
  // Coaches page).
  it("asks Sanity for the section heading and the coaches, head coach first, then by Order", async () => {
    await getCoaches("en");
    const query = fetchFromSanity.mock.calls[0][0];
    expect(query).toContain('_id == "coachesSection"');
    expect(query).toContain('_type == "coach"');
    expect(query).toContain(
      "| order(coalesce(headCoach, false) desc, order asc)",
    );
    expect(query).toMatch(/headCoach,/);
  });

  // The Studio's Head coach switch. A coach saved before the switch existed
  // has no value (null), which counts as off.
  it("says which coach is the head coach, and counts a missing switch as off", async () => {
    const [ana, leo] = answer.coaches;
    fetchFromSanity.mockResolvedValue({
      ...answer,
      coaches: [
        { ...ana, headCoach: true },
        { ...leo, headCoach: null },
      ],
    } as never);
    const coaches = (await getCoaches("en"))!.coaches;
    expect(coaches.map((coach) => coach.headCoach)).toEqual([true, false]);
  });

  it("returns null when the section heading isn't published yet", async () => {
    fetchFromSanity.mockResolvedValue({ ...answer, section: null } as never);
    expect(await getCoaches("en")).toBeNull();
  });

  it("uses Next.js's 'minutes' cache (reused for about 1 minute)", async () => {
    await getCoaches("en");
    expect(cacheLife).toHaveBeenCalledWith("minutes");
  });
});
