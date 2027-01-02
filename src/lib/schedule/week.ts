// Small helpers for the /schedule page (FLU-142).
// - studioDate / studioTime: the date ("2027-01-06") and time ("10:00") on
//   the studio's clock (La Punta), not the visitor's or the server's
// - nextSevenDays: the day picker's days, today first, with their weekdays
// - classStatus: whether today's class is upcoming, in progress (from its
//   start until its length is up) or finished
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

export type ClassStatus = "upcoming" | "inProgress" | "finished";

// "07:00" → 420: minutes since midnight.
function minutesOf(time: string): number {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

// startTime and now: "HH:MM" on the studio's clock, on the same day.
export function classStatus(
  startTime: string,
  durationMinutes: number,
  now: string,
): ClassStatus {
  const start = minutesOf(startTime);
  const current = minutesOf(now);
  if (current < start) return "upcoming";
  if (current < start + durationMinutes) return "inProgress";
  return "finished";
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
