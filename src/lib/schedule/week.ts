// Small helpers for the /schedule page (FLU-142).
// - WEEK_ORDER: the day picker's order. The studio's week starts on Monday,
//   but weekday 0 is Sunday (like Date#getDay()), so Sunday goes last
// - studioWeekday: today's weekday on the studio's clock (La Punta), not the
//   visitor's or the server's
// - coachFor: this week's coach for a timetable class, from Fitco's answer,
//   joined on weekday + start time (Fitco's class names vary week to week, so
//   never on the name)
// Tests: week.test.ts
import type { LiveClass } from "../fitco";
import type { ScheduledClass, Weekday } from "./types";

export const WEEK_ORDER: readonly Weekday[] = [1, 2, 3, 4, 5, 6, 0];

// The studio's time zone, the same one src/lib/fitco.ts uses.
const STUDIO_TIME_ZONE = "America/Mexico_City";

// "Mon", "Tue"…: always in English here, only to look up the number.
const weekdayName = new Intl.DateTimeFormat("en-US", {
  timeZone: STUDIO_TIME_ZONE,
  weekday: "short",
});
const WEEKDAY_NUMBERS: Record<string, Weekday> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

export function studioWeekday(now: Date): Weekday {
  return WEEKDAY_NUMBERS[weekdayName.format(now)];
}

// undefined: Fitco didn't answer (null), doesn't have the class this week, or
// has it without a coach.
export function coachFor(
  live: LiveClass[] | null,
  scheduled: ScheduledClass,
): string | undefined {
  return live?.find(
    (c) =>
      c.weekday === scheduled.weekday && c.startTime === scheduled.startTime,
  )?.coach;
}
