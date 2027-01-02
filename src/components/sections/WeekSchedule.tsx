"use client";
// WeekSchedule: the /schedule page's timetable (FLU-142).
// - A day picker, Monday to Sunday: 7 buttons in a labelled group, the chosen
//   one marked with aria-pressed (so screen readers say "pressed"), today's
//   with aria-current="date". Each shows the short name ("Mon") and tells
//   screen readers the full one ("Monday").
// - Today (on the studio's clock, La Punta) is chosen when the page opens.
//   The server can't know the visitor's "now" without waiting for a real
//   visit, so the first HTML shows Monday and the browser switches to today
//   as soon as it starts (useSyncExternalStore, no hydration error).
// - Below: the chosen day's name (h2) and its classes, one row each: time and
//   length, the class name (by kind, from the dictionary), its focus, this
//   week's coach if Fitco knows it, and a Book button.
// - Same layout on phones and desktop: 7 days fit in a row on a 375px phone,
//   and on desktop one wide list reads better than 7 narrow columns of 3-4
//   classes each, with a Book button in every one.
// - No spots left: bookings and spots live in Fitco.
// - Book opens the Fitco schedule in the SAME tab (FLU-143), so the Back
//   button returns here. Its name includes the class and time ("Book Bike &
//   Beats 07:00") so screen readers can tell the buttons apart.
// - coaches: a promise from the page (Fitco, at request time). The timetable
//   shows straight away; each coach name appears once it answers (Suspense).
//   null = Fitco didn't answer: no coach names, nothing else changes.
// Tests: WeekSchedule.test.tsx

import { Suspense, use, useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/Button";
import { Heading } from "@/components/ui/Heading";
import type { LiveClass } from "@/lib/fitco";
import type { Dictionary } from "@/lib/i18n";
import type { ScheduledClass, Weekday } from "@/lib/schedule/types";
import { WEEK_ORDER, coachFor, studioWeekday } from "@/lib/schedule/week";
import { fitcoScheduleUrl } from "@/lib/site";

type Labels = Dictionary["schedule"];

type WeekScheduleProps = {
  classes: ScheduledClass[];
  coaches: Promise<LiveClass[] | null>;
  labels: Labels;
};

// Today doesn't change while the page is open (except at midnight, which a
// reload fixes), so there is nothing to subscribe to.
const subscribe = () => () => {};
const todayInStudio = () => studioWeekday(new Date());
const unknownOnServer = () => null;

const labelClasses =
  "text-label font-bold tracking-label uppercase md:text-label-lg";

// The day buttons: sand outline, black when chosen (aria-pressed). The focus
// outline is set to black, because the chosen button's white text colour
// would be invisible against the page.
// Phones: the 14px label size with normal letter spacing, because 7 buttons
// share 335px (44px each, 37px on a 320px phone) and "MON" in the 15px
// button style fills a whole button (measured 01-02). Desktop: the button
// style.
const dayButtonClasses =
  "relative flex min-h-12 cursor-pointer items-center justify-center rounded-full border border-brand-sand text-label font-bold tracking-normal uppercase md:text-[15px] md:tracking-button transition-colors duration-200 hover:bg-brand-sand focus-visible:outline-brand-black motion-reduce:transition-none aria-pressed:border-brand-black aria-pressed:bg-brand-black aria-pressed:text-brand-white md:min-h-14";

export function WeekSchedule({ classes, coaches, labels }: WeekScheduleProps) {
  const today = useSyncExternalStore(subscribe, todayInStudio, unknownOnServer);
  // null until the visitor picks a day: then it follows today.
  const [picked, setPicked] = useState<Weekday | null>(null);
  const selected: Weekday = picked ?? today ?? WEEK_ORDER[0];
  const dayClasses = classes.filter((c) => c.weekday === selected);

  return (
    <div className="flex flex-col gap-8 md:gap-12">
      <div
        role="group"
        aria-label={labels.chooseDay}
        className="grid grid-cols-7 gap-1 md:gap-3"
      >
        {WEEK_ORDER.map((day) => (
          <button
            key={day}
            type="button"
            aria-pressed={day === selected}
            aria-current={day === today ? "date" : undefined}
            onClick={() => setPicked(day)}
            className={dayButtonClasses}
          >
            <span aria-hidden="true">{labels.daysShort[day]}</span>
            <span className="sr-only">{labels.days[day]}</span>
            {/* Today: a small dot under the name. */}
            {day === today && (
              <span
                aria-hidden="true"
                className="absolute bottom-1.5 size-1 rounded-full bg-current"
              />
            )}
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-4">
        {selected === today && <p className={labelClasses}>{labels.today}</p>}
        <Heading level={2}>{labels.days[selected]}</Heading>
        {dayClasses.length > 0 ? (
          <ul aria-label={labels.days[selected]} className="mt-2">
            {dayClasses.map((scheduled) => (
              <ClassRow
                key={`${scheduled.weekday}-${scheduled.startTime}`}
                scheduled={scheduled}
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
function ClassRow({
  scheduled,
  coaches,
  labels,
}: {
  scheduled: ScheduledClass;
  coaches: Promise<LiveClass[] | null>;
  labels: Labels;
}) {
  const name = labels.classNames[scheduled.kind];
  return (
    <li className="grid grid-cols-[4.5rem_1fr] gap-x-4 gap-y-4 border-t border-brand-sand py-5 last:border-b md:grid-cols-[8rem_1fr_auto] md:items-center md:gap-x-8 md:py-6">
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
        <Suspense fallback={null}>
          <Coach coaches={coaches} scheduled={scheduled} label={labels.with} />
        </Suspense>
      </div>
      <div className="col-start-2 md:col-start-auto">
        <Button href={fitcoScheduleUrl} newTab={false} size="small">
          {/* The space sits outside the hidden text, or screen readers
              would read "BookBike". A flex button doesn't show it. */}
          {labels.book}{" "}
          <span className="sr-only">
            {name} {scheduled.startTime}
          </span>
        </Button>
      </div>
    </li>
  );
}

// "with Sofi", once Fitco has answered; nothing if it has no coach for this
// class (or didn't answer).
function Coach({
  coaches,
  scheduled,
  label,
}: {
  coaches: Promise<LiveClass[] | null>;
  scheduled: ScheduledClass;
  label: string;
}) {
  const coach = coachFor(use(coaches), scheduled);
  if (!coach) return null;
  return (
    <p className="font-bold">
      {label} {coach}
    </p>
  );
}
