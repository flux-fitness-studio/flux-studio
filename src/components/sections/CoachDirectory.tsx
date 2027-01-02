"use client";
// CoachDirectory: the Coaches page's filter buttons, coach cards and pop-up
// (FLU-127, Kanami's mock-up).
// - Filter buttons: All + each class. A chosen one is black (aria-pressed),
//   and only the coaches who teach that class show. Inside a group named
//   "Filter by class" for screen readers.
// - The cards: 2 per row on phones, 4 on desktop; a short last row sits on
//   the left. Each card is a button (it opens the pop-up): the photo (4:5,
//   its own 4:5 cut, so it isn't trimmed again), the name, and the classes
//   they teach, one per line. It lifts 4px on hover (not with reduced
//   motion).
// - Opening a card shows CoachDialog. When it closes, focus goes back to
//   the card that opened it, so keyboard users don't lose their place.
// - Coach and class names have translate="no" (FLU-77).
// - The head coach (the Studio's Head coach switch) comes first
//   (getCoachesPage sorts them) and has a "Head coach" label under
//   their name on the card (HeadCoachBadge), not in the pop-up.
// "use client" because it remembers the chosen filter and the open coach.
// Tests: CoachDirectory.test.tsx

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import type { CoachProfile } from "@/lib/sanity/coachesPage";
import { CoachDialog } from "./CoachDialog";
import { HeadCoachBadge } from "./HeadCoachBadge";

type CoachDirectoryProps = {
  coaches: CoachProfile[];
  // The class filter buttons, in this order (after All).
  classNames: string[];
  // From the dictionary.
  labels: {
    filter: string; // the button group's name, "Filter by class"
    all: string;
    list: string; // the list's name, "Coaches"
    teaches: string;
    close: string;
    schedule: string;
    headCoach: string; // "Head coach", on the head coach's card
  };
  // The pop-up's View schedule: this language's Schedule page.
  scheduleHref: string;
};

// The filter buttons, like Kanami's mock-up: 44px tall, a 2px black outline,
// black when chosen. Sand on hover, like the site's outlined buttons. The
// colours fade over 300ms (ease-out), the pace of Button's hover sweep
// (BRAND.md), so they don't feel abrupt next to it; not with reduced motion.
const chipClasses =
  "min-h-11 cursor-pointer rounded-full border-2 border-brand-black px-5 font-body text-[15px] font-bold tracking-button uppercase transition-colors duration-300 ease-out motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-black";

export function CoachDirectory({
  coaches,
  classNames,
  labels,
  scheduleHref,
}: CoachDirectoryProps) {
  // null: All.
  const [filter, setFilter] = useState<string | null>(null);
  // The open coach's place in `coaches`, or null when the pop-up is closed.
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  // Each card's button, by the coach's place in `coaches`.
  const cardRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const lastOpened = useRef<number | null>(null);

  // useCallback: the same function between renders, so CoachDialog's Escape
  // listener isn't removed and added again every time.
  const close = useCallback(() => setOpenIndex(null), []);

  // Once the pop-up has closed (and the page is no longer inert), focus goes
  // back to the card that opened it.
  useEffect(() => {
    if (openIndex !== null) {
      lastOpened.current = openIndex;
      return;
    }
    if (lastOpened.current === null) return;
    cardRefs.current[lastOpened.current]?.focus();
    lastOpened.current = null;
  }, [openIndex]);

  const shown = coaches
    .map((coach, index) => ({ coach, index }))
    .filter(({ coach }) => filter === null || coach.classes.includes(filter));
  const open = openIndex === null ? null : coaches[openIndex];

  // One filter button. translate="no" for class names, not for "All".
  function chip(value: string | null, label: string) {
    const chosen = filter === value;
    return (
      <button
        key={label}
        type="button"
        aria-pressed={chosen}
        translate={value === null ? undefined : "no"}
        onClick={() => setFilter(value)}
        className={`${chipClasses} ${
          chosen
            ? "bg-brand-black text-brand-white"
            : "bg-brand-white text-brand-black hover:bg-brand-sand"
        }`}
      >
        {label}
      </button>
    );
  }

  return (
    <>
      <div
        role="group"
        aria-label={labels.filter}
        className="mt-10 flex flex-wrap gap-2"
      >
        {chip(null, labels.all)}
        {classNames.map((name) => chip(name, name))}
      </div>

      {/* grid, not flex: a short last row lines up on the left. */}
      <ul
        aria-label={labels.list}
        className="mt-14 grid grid-cols-2 gap-x-3 gap-y-8 md:grid-cols-4 md:gap-x-6 md:gap-y-12"
      >
        {shown.map(({ coach, index }) => (
          <li key={coach.id}>
            <button
              ref={(element) => {
                cardRefs.current[index] = element;
              }}
              type="button"
              aria-haspopup="dialog"
              onClick={() => setOpenIndex(index)}
              className="flex w-full cursor-pointer flex-col gap-3.5 text-left transition-transform duration-200 ease-out hover:-translate-y-1 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-black motion-reduce:transition-none motion-reduce:hover:translate-y-0"
            >
              <span className="relative block aspect-[4/5] w-full overflow-hidden rounded-2xl bg-brand-sand/55">
                <Image
                  src={coach.photo.portrait}
                  alt={coach.photo.alt}
                  fill
                  // Half the screen on phones, a quarter of the 1200px
                  // column on desktop.
                  sizes="(min-width: 768px) 282px, 50vw"
                  className="object-cover"
                />
              </span>
              <span className="flex flex-col gap-1">
                <span
                  translate="no"
                  className="font-heading text-[22px] leading-[1.1] md:text-[30px]"
                >
                  {coach.name}
                </span>
                {coach.headCoach && (
                  <span className="mb-1">
                    <HeadCoachBadge label={labels.headCoach} />
                  </span>
                )}
                {coach.classes.map((name) => (
                  <span
                    key={name}
                    translate="no"
                    className="text-[17px] leading-[1.3] text-brand-black/72 md:text-[19px]"
                  >
                    {name}
                  </span>
                ))}
              </span>
            </button>
          </li>
        ))}
      </ul>

      {open && (
        <CoachDialog
          coach={open}
          labels={{
            teaches: labels.teaches,
            close: labels.close,
            schedule: labels.schedule,
          }}
          scheduleHref={scheduleHref}
          onClose={close}
        />
      )}
    </>
  );
}
