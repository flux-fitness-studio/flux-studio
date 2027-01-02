// getWeeklySchedule: Flux's fixed weekly timetable from Sanity (FLU-145), in
// one language. The /schedule page (FLU-142) shows it, so the page always has
// something even when Fitco doesn't answer; this week's coach names come from
// Fitco on top of it (FLU-146).
// - Sorted by day (0 = Sunday, like Date#getDay()) then start time, whatever
//   order the owner typed the rows in
// - Returns null until the weeklySchedule entry is published (or if it has no
//   classes), so the page can tell "nothing yet" from a real timetable
// Tests: schedule.test.ts
// Docs: node_modules/next/dist/docs/01-app/01-getting-started/09-revalidating.md
import { cacheLife } from "next/cache";
import type { ClassKind, ScheduledClass, Weekday } from "../schedule/types";
import { sanityClient } from "./client";

// The question to Sanity, in GROQ: the one weeklySchedule entry (structure.ts
// gives it this id), or null if it isn't published, with only these fields.
const scheduleQuery = `*[_id == "weeklySchedule"][0] {
  classes[] { weekday, startTime, durationMinutes, kind, focusEn, focusEs }
}`;

// One row the way Sanity sends it.
type Row = {
  weekday: Weekday;
  startTime: string;
  durationMinutes: number;
  kind: ClassKind;
  focusEn?: string | null;
  focusEs?: string | null;
};
type ScheduleAnswer = { classes: Row[] | null } | null;

// "es" gives the Spanish focus; anything else gives English.
export async function getWeeklySchedule(
  locale: string,
): Promise<ScheduledClass[] | null> {
  // Saved and reused like getFaq: see the comment there (faq.ts).
  "use cache";
  cacheLife("minutes");

  const entry = await sanityClient.fetch<ScheduleAnswer>(scheduleQuery);
  if (!entry?.classes?.length) return null;

  return (
    entry.classes
      .map((row): ScheduledClass => {
        const focus = locale === "es" ? row.focusEs : row.focusEn;
        return {
          weekday: row.weekday,
          startTime: row.startTime,
          durationMinutes: row.durationMinutes,
          kind: row.kind,
          ...(focus ? { focus } : {}),
        };
      })
      // "07:00" < "10:15" as text, because times always have two-digit hours.
      .sort(
        (a, b) =>
          a.weekday - b.weekday || a.startTime.localeCompare(b.startTime),
      )
  );
}
