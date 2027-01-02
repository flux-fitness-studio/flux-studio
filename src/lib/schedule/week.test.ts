// The /schedule page's small helpers (FLU-142): the studio's date and time,
// the 7 days from today, whether a class has started, and the join that adds
// this week's coach from Fitco to a class in the Sanity timetable.
import { describe, expect, it } from "vitest";
import type { LiveClass } from "../fitco";
import {
  WEEK_ORDER,
  coachFor,
  classStatus,
  nextSevenDays,
  studioDate,
  studioTime,
} from "./week";

describe("WEEK_ORDER", () => {
  // Only for the first HTML, before the browser knows today's date.
  it("starts on Monday and ends on Sunday (weekday 0)", () => {
    expect(WEEK_ORDER).toEqual([1, 2, 3, 4, 5, 6, 0]);
  });
});

describe("studioDate and studioTime", () => {
  // La Punta is UTC-6 all year (no summer time since 2022).
  it("is still Sunday 23:59 in the studio when UTC is already Monday", () => {
    const now = new Date("2027-01-04T05:59:00Z");
    expect(studioDate(now)).toBe("2027-01-03");
    expect(studioTime(now)).toBe("23:59");
  });

  it("is Monday 00:00 in the studio from midnight studio time", () => {
    const now = new Date("2027-01-04T06:00:00Z");
    expect(studioDate(now)).toBe("2027-01-04");
    expect(studioTime(now)).toBe("00:00");
  });

  it("writes the time with two-digit hours, 24-hour", () => {
    expect(studioTime(new Date("2027-01-06T13:05:00Z"))).toBe("07:05");
    expect(studioTime(new Date("2027-01-07T00:30:00Z"))).toBe("18:30");
  });
});

describe("nextSevenDays", () => {
  it("gives today and the next 6 days, with their weekdays (0 = Sunday)", () => {
    expect(nextSevenDays("2027-01-02")).toEqual([
      { date: "2027-01-02", weekday: 6 },
      { date: "2027-01-03", weekday: 0 },
      { date: "2027-01-04", weekday: 1 },
      { date: "2027-01-05", weekday: 2 },
      { date: "2027-01-06", weekday: 3 },
      { date: "2027-01-07", weekday: 4 },
      { date: "2027-01-08", weekday: 5 },
    ]);
  });

  it("crosses the end of a month and a year", () => {
    const days = nextSevenDays("2026-12-29").map((d) => d.date);
    expect(days).toEqual([
      "2026-12-29",
      "2026-12-30",
      "2026-12-31",
      "2027-01-01",
      "2027-01-02",
      "2027-01-03",
      "2027-01-04",
    ]);
  });
});

// 01-02: a class is In progress from its start until start + its length,
// then Finished.
describe("classStatus", () => {
  it("is upcoming before the start time", () => {
    expect(classStatus("07:00", 50, "06:59")).toBe("upcoming");
    expect(classStatus("18:00", 60, "09:00")).toBe("upcoming");
  });

  it("is in progress from the start time until its length is up", () => {
    expect(classStatus("07:00", 50, "07:00")).toBe("inProgress");
    expect(classStatus("07:00", 50, "07:49")).toBe("inProgress");
    expect(classStatus("18:30", 45, "19:14")).toBe("inProgress");
  });

  it("is finished once its length is up", () => {
    expect(classStatus("07:00", 50, "07:50")).toBe("finished");
    expect(classStatus("18:30", 45, "19:15")).toBe("finished");
    expect(classStatus("07:00", 50, "23:59")).toBe("finished");
  });
});

describe("coachFor", () => {
  const live: LiveClass[] = [
    { date: "2027-01-04", weekday: 1, startTime: "07:00", coach: "Sofi" },
    { date: "2027-01-11", weekday: 1, startTime: "07:00", coach: "Isa" },
    { date: "2027-01-04", weekday: 1, startTime: "18:00" },
  ];

  it("finds the coach by date and start time", () => {
    expect(coachFor(live, "2027-01-04", "07:00")).toBe("Sofi");
  });

  // The 7 days can hold two Mondays' worth of Fitco data near the edges:
  // next Monday's coach must not show on this Monday.
  it("doesn't take the coach of the same weekday in another week", () => {
    expect(coachFor(live, "2027-01-11", "07:00")).toBe("Isa");
    expect(coachFor(live, "2027-01-18", "07:00")).toBeUndefined();
  });

  it("is undefined when Fitco has that class without a coach", () => {
    expect(coachFor(live, "2027-01-04", "18:00")).toBeUndefined();
  });

  it("is undefined when Fitco didn't answer (null)", () => {
    expect(coachFor(null, "2027-01-04", "07:00")).toBeUndefined();
  });
});
