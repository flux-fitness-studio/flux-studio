import { beforeEach, describe, expect, it, vi } from "vitest";
import { cacheLife } from "next/cache";
import { sanityClient } from "./client";
import { getStudioDetails } from "./studioDetails";

// Fake the connection, so the tests never call the real Sanity database.
vi.mock("./client", () => ({ sanityClient: { fetch: vi.fn() } }));
// Fake Next.js's cache timer, so the tests can check which one is picked.
vi.mock("next/cache", () => ({ cacheLife: vi.fn() }));

const fetchFromSanity = vi.mocked(sanityClient.fetch);

// The Studio details entry the way Sanity sends it.
const entry = {
  phone: "+52 954 127 3792",
  address: {
    street: "Justo Salvador Maldonado Salvador 186, La Punta",
    city: "Puerto Escondido",
    region: "Oaxaca",
    postalCode: "70934",
  },
  hours: [
    {
      days: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
      opens: "06:30",
      closes: "11:30",
    },
    { days: ["Saturday", "Sunday"], opens: "08:30", closes: "12:30" },
  ],
};

beforeEach(() => {
  vi.clearAllMocks();
  fetchFromSanity.mockResolvedValue(entry as never);
});

describe("getStudioDetails", () => {
  it("returns the phone and address", async () => {
    expect(await getStudioDetails("en")).toMatchObject({
      phone: entry.phone,
      address: entry.address,
    });
  });

  // The lines shown in Visit us (hours.ts writes them).
  it("writes the hours lines in English for en", async () => {
    expect((await getStudioDetails("en"))?.hoursLines).toEqual([
      "Mon–Fri · 6:30–11:30 AM",
      "Sat, Sun · 8:30 AM–12:30 PM",
    ]);
  });

  it("writes the hours lines in Spanish for es", async () => {
    expect((await getStudioDetails("es"))?.hoursLines).toEqual([
      "Lun–Vie · 6:30–11:30",
      "Sáb, Dom · 8:30–12:30",
    ]);
  });

  // For search engines (seo.ts): the same rows, untouched, so the page and
  // the search-engine data can't disagree.
  it("also returns the hours as rows of 24-hour times", async () => {
    expect((await getStudioDetails("es"))?.hours).toEqual(entry.hours);
  });

  // The details have one entry, saved under the id "studioDetails"
  // (studio/structure.ts).
  it("asks Sanity for the one Studio details entry", async () => {
    await getStudioDetails("en");
    expect(fetchFromSanity.mock.calls[0][0]).toContain(
      '_id == "studioDetails"',
    );
  });

  it("returns null when the Studio details entry isn't published yet", async () => {
    fetchFromSanity.mockResolvedValue(null as never);
    expect(await getStudioDetails("en")).toBeNull();
  });

  it("uses Next.js's 'minutes' cache (reused for about 1 minute)", async () => {
    await getStudioDetails("en");
    expect(cacheLife).toHaveBeenCalledWith("minutes");
  });
});
