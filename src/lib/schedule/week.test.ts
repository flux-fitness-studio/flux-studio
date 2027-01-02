// The /schedule page's small helpers (FLU-142): the Monday-first day order,
// "today" on the studio's clock, and the join that adds this week's coach
// from Fitco to a class in the Sanity timetable.
import { describe, expect, it } from "vitest";
import type { LiveClass } from "../fitco";
import type { ScheduledClass } from "./types";
import { WEEK_ORDER, coachFor, studioWeekday } from "./week";

const mondayBike: ScheduledClass = {
  weekday: 1,
  startTime: "07:00",
  durationMinutes: 50,
  kind: "bike",
};

describe("WEEK_ORDER", () => {
  it("starts on Monday and ends on Sunday (weekday 0)", () => {
    expect(WEEK_ORDER).toEqual([1, 2, 3, 4, 5, 6, 0]);
  });
});

describe("studioWeekday", () => {
  // La Punta is UTC-6 all year (no summer time since 2022).
  it("is still Sunday in the studio at 23:59, when UTC is already Monday", () => {
    expect(studioWeekday(new Date("2027-01-04T05:59:00Z"))).toBe(0);
  });

  it("is Monday in the studio from midnight studio time", () => {
    expect(studioWeekday(new Date("2027-01-04T06:00:00Z"))).toBe(1);
  });

  it("is Wednesday on a Wednesday afternoon", () => {
    expect(studioWeekday(new Date("2027-01-06T22:00:00Z"))).toBe(3);
  });
});

describe("coachFor", () => {
  const live: LiveClass[] = [
    { date: "2027-01-04", weekday: 1, startTime: "07:00", coach: "Sofi" },
    { date: "2027-01-05", weekday: 2, startTime: "07:00", coach: "Isa" },
    { date: "2027-01-04", weekday: 1, startTime: "18:00" },
  ];

  it("finds this week's coach by weekday and start time", () => {
    expect(coachFor(live, mondayBike)).toBe("Sofi");
  });

  it("doesn't take a coach from another day at the same time", () => {
    expect(coachFor(live, { ...mondayBike, weekday: 3 })).toBeUndefined();
  });

  it("is undefined when Fitco has that class without a coach", () => {
    expect(coachFor(live, { ...mondayBike, startTime: "18:00" })).toBe(
      undefined,
    );
  });

  it("is undefined when Fitco didn't answer (null)", () => {
    expect(coachFor(null, mondayBike)).toBeUndefined();
  });
});
