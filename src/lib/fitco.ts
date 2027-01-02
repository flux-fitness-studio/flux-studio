// fitco: this week's coaches, live from Fitco (FLU-146).
// The /schedule page (FLU-142) shows the weekly timetable from Sanity, which
// always works. This module is the optional live layer on top: for each class
// this week, who is coaching it, read from Fitco's public class search (the
// same data flux.fitcolatam.com/classes shows). The page joins the two on
// weekday + start time. We show no spots: bookings happen in Fitco.
//
// Fitco's search is unofficial and undocumented, so anything odd counts as
// "no live data": getFitcoWeek() returns null and the page shows the Sanity
// timetable alone. It never throws.
// Tests: src/lib/fitco.test.ts (fixture: a real reply, fitco.fixture.json)
import { cacheLife } from "next/cache";
import { fitcoApiUrl, fitcoEstablishmentId } from "./site";

// One class this week, as the schedule page needs it.
export type LiveClass = {
  date: string; // "2027-01-05", studio time (America/Mexico_City)
  weekday: 0 | 1 | 2 | 3 | 4 | 5 | 6; // 0 = Sunday, like Date#getDay()
  startTime: string; // "07:00"
  coach?: string; // cleaned, e.g. "Sofi"
};

// How long to wait for Fitco before showing the page without it.
export const FITCO_TIMEOUT_MS = 3000;

// How long Next.js reuses an answer before asking Fitco again (10 minutes).
const FITCO_REVALIDATE_SECONDS = 600;

// The studio's time zone. Mexico has had no summer time since 2022, so this is
// always UTC-6, but Intl works it out for us either way.
const STUDIO_TIME_ZONE = "America/Mexico_City";

// Fitco's coach names come with extras: "Sofi  COACH ", "Daniel COACH
// INVITADO" (a guest coach). Trim, squash double spaces, and drop a trailing
// "COACH" (or "COACH INVITADO"). Nothing left, or not text: undefined.
export function cleanCoachName(raw: unknown): string | undefined {
  if (typeof raw !== "string") return undefined;
  const name = raw
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\s*\bcoach(\s+invitad[oa])?$/i, "")
    .trim();
  return name || undefined;
}

// "YYYY-MM-DD" for a date's day in the studio (en-CA writes dates that way).
const studioDay = new Intl.DateTimeFormat("en-CA", {
  timeZone: STUDIO_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

// Adds days to a "YYYY-MM-DD" date. Works in UTC, so no time zone can shift it.
function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

// The studio week `now` falls in: Monday to Sunday, as the studio's clock sees
// it (Sunday 22:00 in La Punta is already Monday in UTC, but still this week).
// Throws on an invalid date; getFitcoWeek() turns that into null.
export function studioWeek(now: Date): { from: string; to: string } {
  const today = studioDay.format(now);
  const weekday = new Date(`${today}T00:00:00Z`).getUTCDay();
  const from = addDays(today, -((weekday + 6) % 7)); // back to Monday
  return { from, to: addDays(from, 6) };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

// One lesson from Fitco, or null if it's unusable (so it's skipped).
function parseLesson(lesson: unknown): LiveClass | null {
  if (!isRecord(lesson)) return null;

  // status "0" is every normal class we've seen; anything else is treated as
  // cancelled (we haven't seen what Fitco sends for one).
  if (lesson.status !== undefined && String(lesson.status) !== "0") return null;

  // dateLesson is the studio's date at midnight UTC: "2027-01-05T00:00:00.000Z".
  const date =
    typeof lesson.dateLesson === "string"
      ? /^(\d{4}-\d{2}-\d{2})T/.exec(lesson.dateLesson)?.[1]
      : undefined;
  if (!date) return null;
  const day = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(day.getTime())) return null;

  // startTime: "07:00:00" → "07:00".
  const time =
    typeof lesson.startTime === "string"
      ? /^(\d{2}:\d{2})(:\d{2})?$/.exec(lesson.startTime)?.[1]
      : undefined;
  if (!time) return null;

  const coaches = Array.isArray(lesson.instructors)
    ? lesson.instructors
        .map((i) =>
          isRecord(i) ? cleanCoachName(i.instructorName) : undefined,
        )
        .filter((name): name is string => Boolean(name))
    : [];

  const result: LiveClass = {
    date,
    weekday: day.getUTCDay() as LiveClass["weekday"],
    startTime: time,
  };
  if (coaches.length > 0) result.coach = coaches.join(" & ");
  return result;
}

// Fitco's reply ({ lessons: [...] }) → this week's classes, by date and time.
// null if the reply doesn't look like that any more.
export function parseFitcoLessons(data: unknown): LiveClass[] | null {
  if (!isRecord(data) || !Array.isArray(data.lessons)) return null;
  return data.lessons
    .map(parseLesson)
    .filter((lesson): lesson is LiveClass => lesson !== null)
    .sort(
      (a, b) =>
        a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime),
    );
}

// The request itself, saved by Next.js for 10 minutes so visitors don't each
// ask Fitco. This repo uses Cache Components, where "use cache" + cacheLife
// replace fetch's { next: { revalidate } } (docs:
// node_modules/next/dist/docs/01-app/02-guides/migrating-to-cache-components.md,
// "fetch cache options"). The week's dates are the arguments, so each week is
// saved separately.
// It throws when something goes wrong, instead of returning null, so that a
// failure isn't saved for 10 minutes: the next visit tries Fitco again.
async function fetchFitcoWeek(from: string, to: string): Promise<LiveClass[]> {
  "use cache";
  cacheLife({ revalidate: FITCO_REVALIDATE_SECONDS });

  // Fitco wants the dates as JSON strings: from="2027-01-04" (quotes encoded).
  const params = new URLSearchParams({
    from: JSON.stringify(from),
    to: JSON.stringify(to),
    establishmentId: String(fitcoEstablishmentId),
  });
  const url = `${fitcoApiUrl}/lessons/search?${params}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FITCO_TIMEOUT_MS);
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (response.status !== 200) {
      throw new Error(`Fitco replied ${response.status}`);
    }
    const classes = parseFitcoLessons(await response.json());
    if (!classes) throw new Error("Fitco's reply has a new shape");
    return classes;
  } finally {
    clearTimeout(timer);
  }
}

// This studio week's classes with their coaches, or null if Fitco can't be
// read right now (down, slow, changed, or not JSON). Never throws.
// today: for tests; the page leaves it out.
export async function getFitcoWeek(
  today: Date = new Date(),
): Promise<LiveClass[] | null> {
  try {
    const { from, to } = studioWeek(today);
    return await fetchFitcoWeek(from, to);
  } catch (error) {
    // A note in the server logs (Vercel), so a broken Fitco is noticed.
    console.warn("Fitco live schedule unavailable:", error);
    return null;
  }
}
