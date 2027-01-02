// getWeeklySchedule: Flux's fixed weekly timetable from Sanity (FLU-145).
// Fake Sanity answers only (CONTRIBUTING.md).
import { beforeEach, describe, expect, it, vi } from "vitest";
import { cacheLife } from "next/cache";
import { sanityClient } from "./client";
import { getWeeklySchedule } from "./schedule";

// Fake the connection, so the tests never call the real Sanity database.
vi.mock("./client", () => ({ sanityClient: { fetch: vi.fn() } }));
// Fake Next.js's cache timer, so the tests can check which one is used.
vi.mock("next/cache", () => ({ cacheLife: vi.fn() }));

const fetchFromSanity = vi.mocked(sanityClient.fetch);

// The rows the way Sanity sends them, out of order on purpose (the owner can
// add a row anywhere in the list).
const entry = {
  classes: [
    {
      weekday: 2,
      startTime: "08:00",
      durationMinutes: 50,
      kind: "strength",
      focusEn: "TEST EN FOCUS",
      focusEs: "TEST ES FOCUS",
    },
    { weekday: 1, startTime: "09:15", durationMinutes: 50, kind: "sculpt" },
    { weekday: 0, startTime: "10:15", durationMinutes: 45, kind: "bike" },
    { weekday: 1, startTime: "07:00", durationMinutes: 50, kind: "bike" },
  ],
};

beforeEach(() => {
  fetchFromSanity.mockReset();
  fetchFromSanity.mockResolvedValue(entry as never);
});

describe("getWeeklySchedule", () => {
  it("returns the classes sorted by day (Sunday first) then time, in English", async () => {
    expect(await getWeeklySchedule("en")).toEqual([
      { weekday: 0, startTime: "10:15", durationMinutes: 45, kind: "bike" },
      { weekday: 1, startTime: "07:00", durationMinutes: 50, kind: "bike" },
      { weekday: 1, startTime: "09:15", durationMinutes: 50, kind: "sculpt" },
      {
        weekday: 2,
        startTime: "08:00",
        durationMinutes: 50,
        kind: "strength",
        focus: "TEST EN FOCUS",
      },
    ]);
  });

  it("gives the focus in Spanish for es", async () => {
    const classes = await getWeeklySchedule("es");
    expect(classes?.find((c) => c.kind === "strength")?.focus).toBe(
      "TEST ES FOCUS",
    );
  });

  // No "focus" key at all (not undefined), so the page can test `"focus" in`.
  it("leaves focus out when the row has none", async () => {
    const classes = await getWeeklySchedule("en");
    expect(classes?.[0]).not.toHaveProperty("focus");
  });

  it("asks Sanity for the one weeklySchedule entry and the row fields", async () => {
    await getWeeklySchedule("en");
    const query = fetchFromSanity.mock.calls[0][0] as string;
    expect(query).toContain('_id == "weeklySchedule"');
    for (const field of [
      "weekday",
      "startTime",
      "durationMinutes",
      "kind",
      "focusEn",
      "focusEs",
    ])
      expect(query).toContain(field);
  });

  it("returns null when the entry isn't published", async () => {
    fetchFromSanity.mockResolvedValue(null as never);
    expect(await getWeeklySchedule("en")).toBeNull();
  });

  it("returns null when the entry has no classes", async () => {
    fetchFromSanity.mockResolvedValue({ classes: [] } as never);
    expect(await getWeeklySchedule("en")).toBeNull();
    fetchFromSanity.mockResolvedValue({ classes: null } as never);
    expect(await getWeeklySchedule("en")).toBeNull();
  });

  it("is saved for a few minutes, like the other sections", async () => {
    await getWeeklySchedule("en");
    expect(cacheLife).toHaveBeenCalledWith("minutes");
  });
});
