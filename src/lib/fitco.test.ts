// @vitest-environment node
// fitco.ts: this week's coaches from Fitco's public class search (FLU-146).
// Fitco's data is unofficial, so the rule these tests guard is: anything odd
// gives null (or skips one bad class), and nothing ever throws.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  cleanCoachName,
  FITCO_TIMEOUT_MS,
  getFitcoWeek,
  parseFitcoLessons,
  studioDays,
} from "./fitco";
// A real reply from 2027-01-02, cut to 4 classes (week of 2027-01-04).
import fixture from "./fitco.fixture.json";

// "use cache" is just a string in tests; cacheLife needs a Next.js server.
vi.mock("next/cache", () => ({ cacheLife: vi.fn() }));

// A Wednesday morning in the studio (UTC-6), in the fixture's week.
const wednesday = new Date("2027-01-06T15:00:00Z");

function replyWith(body: unknown, status = 200) {
  return vi.fn(async () => new Response(JSON.stringify(body), { status }));
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("cleanCoachName", () => {
  it.each([
    ["Sofi  COACH ", "Sofi"],
    ["Isa  COACH", "Isa"],
    ["Samy COACH", "Samy"],
    // A guest coach ("invitado").
    ["Daniel COACH INVITADO", "Daniel"],
    ["  Ana   María  coach", "Ana María"],
    // A name with no "COACH" stays as it is.
    ["Lupe", "Lupe"],
  ])("%j → %j", (raw, clean) => {
    expect(cleanCoachName(raw)).toBe(clean);
  });

  it.each([["COACH"], ["   "], [""], [42], [null], [undefined]])(
    "gives undefined for %j",
    (raw) => {
      expect(cleanCoachName(raw)).toBeUndefined();
    },
  );
});

// The /schedule page shows 7 days from today (FLU-142), so Fitco is asked
// for the same days: today to today + 6, on the studio's clock.
describe("studioDays (today and the next 6 days, Mexico City time)", () => {
  it.each([
    // Wednesday midday.
    ["2027-01-06T15:00:00Z", "2027-01-06", "2027-01-12"],
    // Sunday 23:59 in Mexico is already Monday in UTC: still Sunday.
    ["2027-01-04T05:59:00Z", "2027-01-03", "2027-01-09"],
    // Monday 00:30 in Mexico.
    ["2027-01-04T06:30:00Z", "2027-01-04", "2027-01-10"],
    // Across the end of a month.
    ["2027-01-29T18:00:00Z", "2027-01-29", "2027-02-04"],
  ])("%s → %s to %s", (now, from, to) => {
    expect(studioDays(new Date(now))).toEqual({ from, to });
  });
});

describe("parseFitcoLessons", () => {
  it("reads the real reply: date, weekday, start time and clean coach", () => {
    expect(parseFitcoLessons(fixture)).toEqual([
      { date: "2027-01-04", weekday: 1, startTime: "07:00", coach: "Daniel" },
      { date: "2027-01-04", weekday: 1, startTime: "10:15", coach: "Isa" },
      { date: "2027-01-05", weekday: 2, startTime: "07:00", coach: "Sofi" },
      { date: "2027-01-10", weekday: 0, startTime: "10:15", coach: "Michelle" },
    ]);
  });

  it.each([
    ["not an object", "oops"],
    ["null", null],
    ["no lessons list", { msg: "GLOBAL.OK" }],
    ["lessons is not a list", { lessons: { a: 1 } }],
  ])("gives null when the shape changed (%s)", (_, data) => {
    expect(parseFitcoLessons(data)).toBeNull();
  });

  it("skips single bad lessons and keeps the good ones", () => {
    const good = fixture.lessons[0];
    const result = parseFitcoLessons({
      lessons: [
        "not a lesson",
        null,
        { ...good, dateLesson: "tomorrow" },
        { ...good, startTime: 700 },
        { ...good, startTime: "7am" },
        good,
      ],
    });
    expect(result).toEqual([
      { date: "2027-01-04", weekday: 1, startTime: "07:00", coach: "Daniel" },
    ]);
  });

  it("skips cancelled lessons (any status other than 0)", () => {
    const good = fixture.lessons[0];
    expect(
      parseFitcoLessons({ lessons: [{ ...good, status: "1" }, good] }),
    ).toHaveLength(1);
  });

  it("keeps a lesson with no usable coach, without a coach", () => {
    const good = fixture.lessons[0];
    expect(
      parseFitcoLessons({
        lessons: [
          { ...good, instructors: [] },
          { ...good, instructors: "nobody" },
          { ...good, instructors: [{ instructorName: " COACH " }] },
        ],
      }),
    ).toEqual([
      { date: "2027-01-04", weekday: 1, startTime: "07:00" },
      { date: "2027-01-04", weekday: 1, startTime: "07:00" },
      { date: "2027-01-04", weekday: 1, startTime: "07:00" },
    ]);
  });

  it("joins two coaches with &", () => {
    const good = fixture.lessons[0];
    const [lesson] = parseFitcoLessons({
      lessons: [
        {
          ...good,
          instructors: [
            { instructorName: "Sofi  COACH " },
            { instructorName: "Jorge COACH" },
          ],
        },
      ],
    })!;
    expect(lesson.coach).toBe("Sofi & Jorge");
  });

  it("sorts by date, then start time", () => {
    const [a, b] = fixture.lessons.slice(2);
    const result = parseFitcoLessons({ lessons: [b, a] })!;
    expect(result.map((l) => l.date)).toEqual(["2027-01-05", "2027-01-10"]);
  });
});

describe("getFitcoWeek", () => {
  beforeEach(() => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
  });

  it("asks Fitco for today and the next 6 days, and returns the classes", async () => {
    const fetchMock = replyWith(fixture);
    vi.stubGlobal("fetch", fetchMock);

    const week = await getFitcoWeek(wednesday);

    expect(week).toHaveLength(4);
    const [url] = fetchMock.mock.calls[0] as unknown as [string];
    expect(url).toBe(
      "https://api.fitcoapp.net/lessons/search?from=%222027-01-06%22&to=%222027-01-12%22&establishmentId=2841",
    );
  });

  it("gives null on a non-200 reply", async () => {
    vi.stubGlobal("fetch", replyWith({ lessons: [] }, 500));
    expect(await getFitcoWeek(wednesday)).toBeNull();
  });

  it("gives null on a reply that isn't JSON", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("<html>down</html>", { status: 200 })),
    );
    expect(await getFitcoWeek(wednesday)).toBeNull();
  });

  it("gives null when the shape changed", async () => {
    vi.stubGlobal("fetch", replyWith({ classes: [] }));
    expect(await getFitcoWeek(wednesday)).toBeNull();
  });

  it("gives null on a network error", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new TypeError("fetch failed");
      }),
    );
    expect(await getFitcoWeek(wednesday)).toBeNull();
  });

  it(`gives null when Fitco takes longer than ${FITCO_TIMEOUT_MS} ms`, async () => {
    vi.useFakeTimers();
    // A fetch that only ends when it's stopped.
    vi.stubGlobal(
      "fetch",
      vi.fn(
        (_url: string, init?: RequestInit) =>
          new Promise<Response>((_, reject) => {
            init?.signal?.addEventListener("abort", () =>
              reject(new DOMException("aborted", "AbortError")),
            );
          }),
      ),
    );

    const week = getFitcoWeek(wednesday);
    await vi.advanceTimersByTimeAsync(FITCO_TIMEOUT_MS);

    expect(await week).toBeNull();
  });

  it("gives null for an invalid date instead of throwing", async () => {
    vi.stubGlobal("fetch", replyWith(fixture));
    expect(await getFitcoWeek(new Date("not a date"))).toBeNull();
  });
});
