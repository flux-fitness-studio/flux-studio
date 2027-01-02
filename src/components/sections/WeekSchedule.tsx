"use client";
// WeekSchedule: the /schedule page's timetable (FLU-142).
// - A day picker: today and the next 6 days (studio time, La Punta), 7
//   buttons in a labelled group, each showing the short day and date ("Sat
//   2"; Spanish "sáb 2", from Intl) and telling screen readers the full one
//   ("Saturday, January 2"). The chosen one has aria-pressed (screen readers
//   say "pressed"), today's aria-current="date". Today is chosen when the
//   page opens, with a "Today" label above its name.
// - The picked day is kept in the address as a date, /en/schedule?day=
//   2027-01-11 (01-02), so Book on Fitco, then Back, reopens on it. A date,
//   not a weekday: it can't mean two days, and an old link runs out by
//   itself. The address is read in the browser, like "now", so the page is
//   still built once (no searchParams on the server). A day that isn't one
//   of the 7 (past, too far, not a date) opens on today. A tap replaces the
//   address (replaceState) instead of adding to the history, so Back from
//   the schedule still leaves the page.
// - "Now" is read in the browser, not on the server: the page is built once
//   before anyone visits (Cache Components), so it can't know the date. The
//   first HTML shows Monday to Sunday without dates, and the browser switches
//   to the 7 days as soon as it starts (useSyncExternalStore, no hydration
//   error). It checks the clock every 30 seconds, so a class turns In
//   progress, then Finished, while the page stays open.
// - Below: the chosen day's name (h2) and its classes, one row each: time and
//   length, the class name (by kind, from the dictionary), its focus, the
//   coach Fitco has for that date if it knows, and a Book button.
// - Today's classes that have started say In progress until their length is
//   up, then Finished, instead of Book (plain text: not a link or a button),
//   so they don't look bookable. Both are greyed out, In progress a little
//   less (01-02).
// - Same layout on phones and desktop: 7 days fit in a row on a 375px phone,
//   and on desktop one wide list reads better than 7 narrow columns of 3-4
//   classes each, with a Book button in every one.
// - No spots left: bookings and spots live in Fitco.
// - "Book on Fitco ↗" opens the Fitco schedule in the SAME tab (FLU-143), so
//   the Back button returns here. The arrow is drawn and hidden from screen
//   readers; the name includes the class and time ("Book on Fitco Bike &
//   Beats 07:00") so screen readers can tell the buttons apart.
// - coaches: a promise from the page (Fitco, at request time, today to today
//   + 6). The timetable shows straight away; each coach name appears once it
//   answers (Suspense). null = Fitco didn't answer: no coach names.
// Tests: WeekSchedule.test.tsx

import { Suspense, use, useMemo, useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/Button";
import { Heading } from "@/components/ui/Heading";
import type { LiveClass } from "@/lib/fitco";
import type { Dictionary } from "@/lib/i18n";
import type { ScheduledClass, Weekday } from "@/lib/schedule/types";
import type { ClassStatus } from "@/lib/schedule/week";
import {
  WEEK_ORDER,
  classStatus,
  coachFor,
  nextSevenDays,
  studioDate,
  studioTime,
} from "@/lib/schedule/week";
import { fitcoScheduleUrl } from "@/lib/site";
import { FitcoArrow } from "./FitcoArrow";

type Labels = Dictionary["schedule"];

type WeekScheduleProps = {
  classes: ScheduledClass[];
  coaches: Promise<LiveClass[] | null>;
  labels: Labels;
  locale: string; // "en" or "es", for the day names and dates
};

// The clock, read in the browser only. The snapshot is the current minute (a
// number), so React re-renders once a minute at most, not on every check.
const MINUTE = 60_000;
function subscribe(onChange: () => void) {
  const timer = setInterval(onChange, 30_000);
  return () => clearInterval(timer);
}
const currentMinute = () => Math.floor(Date.now() / MINUTE);
const unknownOnServer = () => null;

// The address's ?day=, read in the browser only (null on the server). The
// address only changes by our own taps, which update the state too, so
// there's nothing to listen to.
const noChanges = () => () => {};
const dayInAddress = () =>
  new URLSearchParams(window.location.search).get("day");

// Puts the picked day in the address, keeping the rest of it, without a new
// history entry.
function rememberDay(date: string) {
  const url = new URL(window.location.href);
  url.searchParams.set("day", date);
  window.history.replaceState(null, "", url);
}

// Intl's languages for the day names: "sáb" in Mexican Spanish.
const intlLocales: Record<string, string> = { en: "en-US", es: "es-MX" };

// One button of the picker. date: undefined in the first HTML (Monday to
// Sunday, before the browser knows today).
type Day = { key: string; weekday: Weekday; date?: string };

const labelClasses =
  "text-label font-bold tracking-label uppercase md:text-label-lg";

// The day buttons: sand outline, black when chosen (aria-pressed). The focus
// outline is set to black, because the chosen button's white text colour
// would be invisible against the page.
// Phones: the 14px label size with normal letter spacing, because 7 buttons
// share 335px (44px each, 37px on a 320px phone) and "MON" in the 15px
// button style fills a whole button (measured 01-02). Desktop: the button
// style. 56px tall: the day and its date are on two lines.
const dayButtonClasses =
  "flex min-h-14 cursor-pointer items-center justify-center rounded-full border border-brand-sand text-label font-bold tracking-normal uppercase md:text-[15px] md:tracking-button transition-colors duration-200 hover:bg-brand-sand focus-visible:outline-brand-black motion-reduce:transition-none aria-pressed:border-brand-black aria-pressed:bg-brand-black aria-pressed:text-brand-white";

export function WeekSchedule({
  classes,
  coaches,
  labels,
  locale,
}: WeekScheduleProps) {
  const minute = useSyncExternalStore(
    subscribe,
    currentMinute,
    unknownOnServer,
  );
  const now = minute === null ? null : new Date(minute * MINUTE);
  const today = now ? studioDate(now) : undefined;
  const nowTime = now ? studioTime(now) : undefined;

  // Dates are written for UTC midday, so no time zone can shift the day.
  const names = useMemo(() => {
    const lang = intlLocales[locale] ?? intlLocales.en;
    const short = new Intl.DateTimeFormat(lang, {
      weekday: "short",
      timeZone: "UTC",
    });
    const long = new Intl.DateTimeFormat(lang, {
      weekday: "long",
      day: "numeric",
      month: "long",
      timeZone: "UTC",
    });
    return (day: Day) => {
      if (!day.date) {
        return {
          short: labels.daysShort[day.weekday],
          long: labels.days[day.weekday],
        };
      }
      const noon = new Date(`${day.date}T12:00:00Z`);
      return {
        short: short.format(noon),
        number: String(noon.getUTCDate()),
        long: long.format(noon),
      };
    };
  }, [locale, labels]);

  const days: Day[] = today
    ? nextSevenDays(today).map((d) => ({ key: d.date, ...d }))
    : WEEK_ORDER.map((weekday) => ({ key: String(weekday), weekday }));
  // null until the visitor picks a day: then it's the day in the address if
  // it's one of the 7, or else today (the first day).
  const [picked, setPicked] = useState<string | null>(null);
  const addressDay = useSyncExternalStore(
    noChanges,
    dayInAddress,
    unknownOnServer,
  );
  const selected =
    days.find((d) => d.key === (picked ?? addressDay)) ?? days[0];
  const selectedIsToday = today !== undefined && selected.date === today;
  const dayClasses = classes.filter((c) => c.weekday === selected.weekday);
  const selectedName = names(selected).long;

  return (
    <div className="flex flex-col gap-8 md:gap-12">
      <div
        role="group"
        aria-label={labels.chooseDay}
        className="grid grid-cols-7 gap-1 md:gap-3"
      >
        {days.map((day) => {
          const name = names(day);
          const isToday = today !== undefined && day.date === today;
          return (
            <button
              key={day.key}
              type="button"
              aria-pressed={day.key === selected.key}
              aria-current={isToday ? "date" : undefined}
              onClick={() => {
                setPicked(day.key);
                if (day.date) rememberDay(day.date);
              }}
              className={dayButtonClasses}
            >
              {/* The day on top, its date under it. */}
              {/* The day on top, its date under it, then today's dot. The
                  dot is in this column (invisible on other days, so the
                  dates line up), not over the button's edge: there it
                  touched the date (measured 01-02). */}
              <span
                aria-hidden="true"
                className="flex flex-col items-center leading-tight"
              >
                <span>{name.short}</span>
                {name.number && (
                  <>
                    {" "}
                    <span className="text-[17px] md:text-[18px]">
                      {name.number}
                    </span>
                  </>
                )}
                <span
                  className={`mt-1 size-1 rounded-full bg-current ${isToday ? "" : "invisible"}`}
                />
              </span>
              <span className="sr-only">{name.long}</span>
            </button>
          );
        })}
      </div>

      <div className="flex flex-col gap-4">
        {selectedIsToday && <p className={labelClasses}>{labels.today}</p>}
        <Heading level={2}>{selectedName}</Heading>
        {dayClasses.length > 0 ? (
          <ul aria-label={selectedName} className="mt-2">
            {dayClasses.map((scheduled) => (
              <ClassRow
                key={`${scheduled.weekday}-${scheduled.startTime}`}
                scheduled={scheduled}
                date={selected.date}
                status={
                  selectedIsToday && nowTime !== undefined
                    ? classStatus(
                        scheduled.startTime,
                        scheduled.durationMinutes,
                        nowTime,
                      )
                    : "upcoming"
                }
                coaches={coaches}
                labels={labels}
              />
            ))}
          </ul>
        ) : (
          <p>{labels.noClasses}</p>
        )}
      </div>
    </div>
  );
}

// One class. Phones: time on the left, the rest beside it, Book below the
// name. Desktop: time, name, Book in one row.
// status: upcoming (Book), or today's class in progress or finished: plain
// text instead of the Book button, greyed out (black at 75% or 60%, still
// readable).
const statusGrey: Record<ClassStatus, string> = {
  upcoming: "",
  inProgress: "text-brand-black/75",
  finished: "text-brand-black/60",
};

function ClassRow({
  scheduled,
  date,
  status,
  coaches,
  labels,
}: {
  scheduled: ScheduledClass;
  date: string | undefined;
  status: ClassStatus;
  coaches: Promise<LiveClass[] | null>;
  labels: Labels;
}) {
  const name = labels.classNames[scheduled.kind];
  return (
    <li
      className={`grid grid-cols-[4.5rem_1fr] gap-x-4 gap-y-4 border-t border-brand-sand py-5 last:border-b md:grid-cols-[8rem_1fr_auto] md:items-center md:gap-x-8 md:py-6 ${statusGrey[status]}`}
    >
      <div>
        <p className="font-bold">{scheduled.startTime}</p>
        <p className="text-[17px] md:text-[18px]">
          {scheduled.durationMinutes} {labels.minutes}
        </p>
      </div>
      <div className="flex flex-col gap-1">
        <Heading level={3}>{name}</Heading>
        {scheduled.focus && <p>{scheduled.focus}</p>}
        {/* Nothing while Fitco is still answering: the row doesn't wait. */}
        {date && (
          <Suspense fallback={null}>
            <Coach
              coaches={coaches}
              date={date}
              startTime={scheduled.startTime}
              label={labels.with}
            />
          </Suspense>
        )}
      </div>
      <div className="col-start-2 md:col-start-auto">
        {status !== "upcoming" ? (
          <p className="text-[15px] font-bold tracking-button uppercase">
            {status === "inProgress" ? labels.inProgress : labels.finished}
          </p>
        ) : (
          <Button href={fitcoScheduleUrl} newTab={false} size="small">
            {/* The space sits outside the hidden text, or screen readers
                would read "BookBike". A flex button doesn't show it. */}
            {labels.book}{" "}
            <span className="sr-only">
              {name} {scheduled.startTime}
            </span>
            <FitcoArrow />
          </Button>
        )}
      </div>
    </li>
  );
}

// "with Sofi", once Fitco has answered; nothing if it has no coach for this
// class on this date (or didn't answer).
function Coach({
  coaches,
  date,
  startTime,
  label,
}: {
  coaches: Promise<LiveClass[] | null>;
  date: string;
  startTime: string;
  label: string;
}) {
  const coach = coachFor(use(coaches), date, startTime);
  if (!coach) return null;
  return (
    <p className="font-bold">
      {label} {coach}
    </p>
  );
}
