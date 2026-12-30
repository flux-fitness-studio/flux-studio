// getCoachesPage: the Coaches page's content from Sanity (FLU-127), in one
// language: the page's title and intro (the coachesPage entry) and every
// coach with the fields FLU-126 adds. Fake Sanity answers only
// (CONTRIBUTING.md).
import { beforeEach, describe, expect, it, vi } from "vitest";
import { cacheLife } from "next/cache";
import { sanityClient } from "./client";
import { getCoachesPage } from "./coachesPage";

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
  landscapePhotoUrl: vi.fn(
    (photo: { asset: { _ref: string } }) => `4:3 ${photo.asset._ref}`,
  ),
  sharePhotoUrl: vi.fn(
    (photo: { asset: { _ref: string } }) => `share ${photo.asset._ref}`,
  ),
}));

const fetchFromSanity = vi.mocked(sanityClient.fetch);

// One coach the way Sanity sends it, with FLU-126's field names.
function sanityCoach(n: number, classes: string[]) {
  return {
    _id: `test-coach-${n}`,
    name: `TEST COACH ${n}`,
    classes,
    bioEn: `TEST EN BIO ${n}`,
    bioEs: `TEST ES BIO ${n}`,
    funFactEn: `TEST EN FUN FACT ${n}`,
    funFactEs: `TEST ES FUN FACT ${n}`,
    portrait: {
      asset: { _ref: `image-coach${n}-1200x1600-jpg` },
      hotspot: { x: 0.5, y: 0.3, width: 0.2, height: 0.2 },
      altEn: `TEST EN ALT ${n}`,
      altEs: `TEST ES ALT ${n}`,
    },
  };
}

// What Sanity sends back for one question that asks for two things at once:
// - page: the one coachesPage entry (title and intro, both languages)
// - coaches: every coach, already sorted by its Order field
function answer() {
  return {
    page: {
      titleEn: "TEST EN TITLE",
      titleEs: "TEST ES TITLE",
      introEn: "TEST EN INTRO",
      introEs: "TEST ES INTRO",
    },
    coaches: [
      sanityCoach(1, ["Bike & Beats"]),
      sanityCoach(2, ["Strength & Tempo", "Sculpt & Pulse"]),
    ],
  };
}

function sanitySends(value: unknown) {
  fetchFromSanity.mockResolvedValue(value as never);
}

beforeEach(() => {
  fetchFromSanity.mockReset();
  sanitySends(answer());
});

describe("getCoachesPage", () => {
  it("returns the English title, intro and coaches for en", async () => {
    expect(await getCoachesPage("en")).toEqual({
      title: "TEST EN TITLE",
      intro: "TEST EN INTRO",
      coaches: [
        {
          id: "test-coach-1",
          name: "TEST COACH 1",
          classes: ["Bike & Beats"],
          photo: {
            portrait: "4:5 image-coach1-1200x1600-jpg",
            landscape: "4:3 image-coach1-1200x1600-jpg",
            alt: "TEST EN ALT 1",
          },
          bio: "TEST EN BIO 1",
          funFact: "TEST EN FUN FACT 1",
          headCoach: false,
        },
        {
          id: "test-coach-2",
          name: "TEST COACH 2",
          classes: ["Strength & Tempo", "Sculpt & Pulse"],
          photo: {
            portrait: "4:5 image-coach2-1200x1600-jpg",
            landscape: "4:3 image-coach2-1200x1600-jpg",
            alt: "TEST EN ALT 2",
          },
          bio: "TEST EN BIO 2",
          funFact: "TEST EN FUN FACT 2",
          headCoach: false,
        },
      ],
      shareImage: {
        src: "share image-coach1-1200x1600-jpg",
        alt: "TEST EN ALT 1",
      },
    });
  });

  // Names and class names stay as typed; everything else is Spanish.
  it("returns the Spanish text and alt text for es, with names and classes as they are", async () => {
    const content = await getCoachesPage("es");
    expect(content?.title).toBe("TEST ES TITLE");
    expect(content?.intro).toBe("TEST ES INTRO");
    expect(content?.coaches[1]).toMatchObject({
      name: "TEST COACH 2",
      classes: ["Strength & Tempo", "Sculpt & Pulse"],
      photo: { alt: "TEST ES ALT 2" },
      bio: "TEST ES BIO 2",
      funFact: "TEST ES FUN FACT 2",
    });
  });

  // Head coach first, then Order: the same sort as the Home page
  // (coachOrder.ts).
  it("asks Sanity for the coachesPage entry and the coaches, head coach first, then by Order, with FLU-126's fields", async () => {
    await getCoachesPage("en");
    const query = fetchFromSanity.mock.calls[0][0] as string;
    expect(query).toContain('_id == "coachesPage"');
    expect(query).toContain('_type == "coach"');
    expect(query).toContain(
      "| order(coalesce(headCoach, false) desc, order asc)",
    );
    for (const field of [
      "headCoach",
      "titleEn",
      "titleEs",
      "introEn",
      "introEs",
      "bioEn",
      "bioEs",
      "funFactEn",
      "funFactEs",
      "hotspot",
    ]) {
      expect(query, field).toContain(field);
    }
  });

  // Two coaches can share a name (two Anas): Sanity's _id tells them apart.
  it("asks Sanity for each coach's _id and gives it as id, unique even when two coaches share a name", async () => {
    const query =
      (await getCoachesPage("en"), fetchFromSanity.mock.calls[0][0] as string);
    expect(query).toMatch(/_type == "coach"[^{]*\{\s*_id,/);
    const twin = { ...sanityCoach(3, ["Bike & Beats"]), name: "TEST COACH 1" };
    sanitySends({ ...answer(), coaches: [...answer().coaches, twin] });
    const content = await getCoachesPage("en");
    expect(content?.coaches.map((coach) => [coach.id, coach.name])).toEqual([
      ["test-coach-1", "TEST COACH 1"],
      ["test-coach-2", "TEST COACH 2"],
      ["test-coach-3", "TEST COACH 1"],
    ]);
  });

  it("uses Next.js's 'minutes' cache (reused for about 1 minute)", async () => {
    await getCoachesPage("en");
    expect(cacheLife).toHaveBeenCalledWith("minutes");
  });

  describe("returns null (the page is 'not found')", () => {
    it("while the coachesPage entry isn't published", async () => {
      sanitySends({ ...answer(), page: null });
      expect(await getCoachesPage("en")).toBeNull();
    });

    it.each([
      ["no title", { titleEn: null }],
      ["a blank title", { titleEn: "   " }],
      ["no intro", { introEn: undefined }],
    ])("with %s in this language", async (_, missing) => {
      sanitySends({ ...answer(), page: { ...answer().page, ...missing } });
      expect(await getCoachesPage("en")).toBeNull();
    });

    // English filled in, Spanish not yet: /es is "not found", /en works.
    it("in Spanish while only the English is filled in", async () => {
      sanitySends({
        ...answer(),
        page: { ...answer().page, titleEs: null, introEs: null },
      });
      expect(await getCoachesPage("es")).toBeNull();
      expect(await getCoachesPage("en")).not.toBeNull();
    });
  });

  // FLU-126: Spanish bios still to come. A missing one is left out of the
  // pop-up, never taken from the other language.
  describe("a missing bio or fun fact", () => {
    it.each([
      ["missing", undefined],
      ["null", null],
      ["blank", "  "],
    ])(
      "leaves out a %s Spanish bio, without using the English one",
      async (_, value) => {
        const coaches = answer().coaches;
        coaches[0] = { ...coaches[0], bioEs: value as never };
        sanitySends({ ...answer(), coaches });
        const coach = (await getCoachesPage("es"))!.coaches[0];
        expect(coach).not.toHaveProperty("bio");
        expect(coach.funFact).toBe("TEST ES FUN FACT 1"); // the rest stays
      },
    );

    it("leaves out a missing fun fact (it's optional)", async () => {
      const coaches = answer().coaches;
      coaches[1] = { ...coaches[1], funFactEn: null as never };
      sanitySends({ ...answer(), coaches });
      const coach = (await getCoachesPage("en"))!.coaches[1];
      expect(coach).not.toHaveProperty("funFact");
      expect(coach.bio).toBe("TEST EN BIO 2");
    });

    // Until FLU-126 is in the Studio, coaches have no bio fields at all.
    it("still shows coaches before FLU-126 adds bios", async () => {
      const coaches = answer().coaches.map((coach) => ({
        _id: coach._id,
        name: coach.name,
        classes: coach.classes,
        portrait: coach.portrait,
      }));
      sanitySends({ ...answer(), coaches });
      const content = await getCoachesPage("en");
      expect(content?.coaches).toHaveLength(2);
      expect(content?.coaches[0]).not.toHaveProperty("bio");
      expect(content?.coaches[0]).not.toHaveProperty("funFact");
    });
  });

  // A broken card is worse than no card.
  describe("leaves out a coach who isn't filled in yet", () => {
    it.each([
      ["no name", { name: null }],
      ["a blank name", { name: " " }],
      ["no photo", { portrait: null }],
    ])("%s", async (_, missing) => {
      const coaches = answer().coaches;
      coaches[0] = { ...coaches[0], ...missing } as never;
      sanitySends({ ...answer(), coaches });
      const content = await getCoachesPage("en");
      expect(content?.coaches.map((coach) => coach.name)).toEqual([
        "TEST COACH 2",
      ]);
    });

    it("no alt text in this language", async () => {
      const coaches = answer().coaches;
      coaches[0] = {
        ...coaches[0],
        portrait: { ...coaches[0].portrait, altEs: "" },
      };
      sanitySends({ ...answer(), coaches });
      expect((await getCoachesPage("es"))!.coaches).toHaveLength(1);
      expect((await getCoachesPage("en"))!.coaches).toHaveLength(2);
    });
  });

  it("gives a coach with no classes ticked an empty list", async () => {
    const coaches = answer().coaches;
    coaches[0] = { ...coaches[0], classes: null as never };
    sanitySends({ ...answer(), coaches });
    expect((await getCoachesPage("en"))!.coaches[0].classes).toEqual([]);
  });

  it("returns no coaches when none are published", async () => {
    sanitySends({ ...answer(), coaches: null });
    expect((await getCoachesPage("en"))!.coaches).toEqual([]);
  });

  // FLU-137: the link preview shows the first coach, the head coach when
  // there is one (Sanity sends them head coach first), in this language.
  it("shares the first coach's photo, with its alt text in this language", async () => {
    expect((await getCoachesPage("es"))!.shareImage).toEqual({
      src: "share image-coach1-1200x1600-jpg",
      alt: "TEST ES ALT 1",
    });
  });

  it("has no share photo when no coach is ready", async () => {
    sanitySends({ ...answer(), coaches: null });
    expect((await getCoachesPage("en"))!.shareImage).toBeUndefined();
  });

  // The Studio's Head coach switch. A coach saved before the switch existed
  // has no value (null), which counts as off.
  it("says which coach is the head coach, and counts a missing switch as off", async () => {
    const coaches = answer().coaches;
    sanitySends({
      ...answer(),
      coaches: [
        { ...coaches[0], headCoach: true },
        { ...coaches[1], headCoach: null },
      ],
    });
    const content = await getCoachesPage("en");
    expect(content!.coaches.map((coach) => coach.headCoach)).toEqual([
      true,
      false,
    ]);
  });
});
