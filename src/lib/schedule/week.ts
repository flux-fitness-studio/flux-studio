// Small helpers for the /schedule page (FLU-142).
// - studioDate / studioTime: the date ("2027-01-06") and time ("10:00") on
//   the studio's clock (La Punta), not the visitor's or the server's
// - nextSevenDays: the day picker's days, today first, with their weekdays
// - hasStarted: whether a class's start time has come (on today)
// - coachFor: the coach Fitco has for a class on a date, joined on date +
//   start time (Fitco's class names vary week to week, so never on the name,
//   and never on the weekday alone: that would mix up two Mondays)
// - WEEK_ORDER: Monday to Sunday, only for the page's first HTML, before the
//   browser knows today's date
// Tests: week.test.ts
import type { LiveClass } from "../fitco";
import type { Weekday } from "./types";

export const WEEK_ORDER: readonly Weekday[] = [1, 2, 3, 4, 5, 6, 0];

// The studio's time zone, the same one src/lib/fitco.ts uses.
export const STUDIO_TIME_ZONE = "America/Mexico_City";

// en-CA writes dates as YYYY-MM-DD.
const dateFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: STUDIO_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
// 24-hour, two-digit hours: "07:05".
const timeFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: STUDIO_TIME_ZONE,
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

export function studioDate(now: Date): string {
  return dateFormat.format(now);
}

export function studioTime(now: Date): string {
  return timeFormat.format(now);
}

export type PickerDay = { date: string; weekday: Weekday };

// today: "2027-01-02". Works in UTC, so no time zone can shift a day.
export function nextSevenDays(today: string): PickerDay[] {
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(`${today}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + i);
    return {
      date: d.toISOString().slice(0, 10),
      weekday: d.getUTCDay() as Weekday,
    };
  });
}

// "07:00" vs "09:30": times always have two-digit hours, so text order is
// time order.
export function hasStarted(startTime: string, now: string): boolean {
  return now >= startTime;
}

// undefined: Fitco didn't answer (null), doesn't have the class that day, or
// has it without a coach.
export function coachFor(
  live: LiveClass[] | null,
  date: string,
  startTime: string,
): string | undefined {
  return live?.find((c) => c.date === date && c.startTime === startTime)?.coach;
}
