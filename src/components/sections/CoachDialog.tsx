"use client";
// CoachDialog: the pop-up with one coach's details, on the Coaches page
// (FLU-127, Kanami's mock-up). Opened by a coach card (CoachDirectory).
// - Photo, name, "Teaches" with their classes, bio, fun fact (each only if
//   there is one), and View schedule (Fitco, new tab)
// - Desktop: centred, 880px wide, photo on the left (5 parts to 7). Phones: a
//   sheet near the bottom of the screen, the photo on top in 4:3 (its own
//   4:3 cut, landscapePhotoUrl, so the face stays in view).
// - Over the page, dimmed (black at 45%). Clicking the dimmed page closes
//   it; it's not a button, so Tab and screen readers skip it (× and Escape
//   are there for them).
// - Like the chat window on phones: focus moves into it when it opens, Tab
//   stays inside, the page behind is inert and can't scroll
//   (src/lib/inert.ts). Escape and × close it. CoachDirectory puts focus
//   back on the card that opened it.
// - Coach and class names have translate="no" (FLU-77: "Blanca" isn't
//   "White").
// - The head coach has a "Head coach" label (HeadCoachBadge) above their
//   name: under it, it stacked on "Teaches" (on the card it's under).
// Tests: CoachDialog.test.tsx

import Image from "next/image";
import { useEffect, useId, useRef } from "react";
import { Button } from "@/components/ui/Button";
import { keepTabInside, makeRestOfPageInert } from "@/lib/inert";
import type { CoachProfile } from "@/lib/sanity/coachesPage";
import { fitcoScheduleUrl } from "@/lib/site";
import { HeadCoachBadge } from "./HeadCoachBadge";

type CoachDialogProps = {
  coach: CoachProfile;
  // From the dictionary: "Teaches", the × button's name, "View schedule",
  // "Head coach".
  labels: {
    teaches: string;
    close: string;
    schedule: string;
    headCoach: string;
  };
  // Keep the same function between renders (useCallback), or the Escape
  // listener is added again every time.
  onClose: () => void;
};

export function CoachDialog({ coach, labels, onClose }: CoachDialogProps) {
  const layerRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  // Names the dialog after the coach (aria-labelledby).
  const nameId = useId();

  // Opening: focus moves to the dialog itself, so screen readers read the
  // coach's name first. The page behind is inert and can't scroll until it
  // closes.
  useEffect(() => {
    const layer = layerRef.current;
    if (!layer) return;
    const giveBackPage = makeRestOfPageInert(layer);
    const html = document.documentElement;
    html.classList.add("overflow-hidden");
    dialogRef.current?.focus();
    return () => {
      giveBackPage();
      html.classList.remove("overflow-hidden");
    };
  }, []);

  // Escape closes it wherever focus is.
  useEffect(() => {
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [onClose]);

  return (
    // The layer over the whole screen. Phones: the sheet sits at the bottom,
    // 12px from the edges. Desktop: centred, 40px from the edges.
    <div
      ref={layerRef}
      className="fixed inset-0 z-30 flex items-end justify-center p-3 md:items-center md:p-10"
    >
      {/* The dimmed page: a click closes the pop-up. Not a button on
          purpose (Tab and screen readers skip it). */}
      <div
        data-coach-backdrop
        aria-hidden="true"
        onClick={onClose}
        className="absolute inset-0 cursor-pointer bg-brand-black/45"
      />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={nameId}
        // Focusable from code only (it gets focus on opening).
        tabIndex={-1}
        onKeyDown={(event) => keepTabInside(event, event.currentTarget)}
        className="relative grid max-h-full w-full grid-cols-1 overflow-y-auto rounded-[20px] bg-brand-white text-brand-black shadow-[0_24px_60px_rgba(0,0,0,0.25)] outline-none md:w-[880px] md:max-w-full md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]"
      >
        {/* The photo. Phones: 4:3 on top. Desktop: the left column, 4:5,
            at least 460px tall. Each is its own cut of the photo, so it
            fills its box without being trimmed again. */}
        <div className="relative aspect-[4/3] w-full bg-brand-sand/55 md:hidden">
          <Image
            src={coach.photo.landscape}
            alt={coach.photo.alt}
            fill
            sizes="100vw"
            className="object-cover"
          />
        </div>
        <div className="relative hidden min-h-[460px] w-full bg-brand-sand/55 md:block">
          <Image
            src={coach.photo.portrait}
            alt={coach.photo.alt}
            fill
            sizes="367px"
            className="object-cover"
          />
        </div>

        <div className="flex flex-col gap-5 px-6 py-7 md:px-11 md:pt-12 md:pb-10">
          {/* The head coach's label sits above the name, close to it (gap-2),
              so it doesn't stack on "Teaches" below. */}
          <div className="flex flex-col gap-2 pr-12">
            {coach.headCoach && <HeadCoachBadge label={labels.headCoach} />}
            {/* pr-12 (on the div): room for the × button. 40px on phones and
                desktop. */}
            <h2
              id={nameId}
              translate="no"
              className="font-heading text-heading-2"
            >
              {coach.name}
            </h2>
          </div>
          {coach.classes.length > 0 && (
            <div className="flex flex-col gap-2.5">
              <p className="text-label font-bold tracking-label uppercase md:text-label-lg">
                {labels.teaches}
              </p>
              {/* Sand tags with small corners (12-30): outlined pills looked
                  like the site's buttons and the class filters above, and
                  plain text ran into the bio. A sand fill and no outline
                  isn't a button style on the site. */}
              <ul className="flex flex-wrap gap-2">
                {coach.classes.map((name) => (
                  <li
                    key={name}
                    translate="no"
                    className="rounded bg-brand-sand px-2.5 py-1 text-[18px] leading-[1.3] text-brand-black"
                  >
                    {name}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {/* whitespace-pre-line: keeps the line breaks typed in Sanity. */}
          {coach.bio && (
            <p className="text-[17px] whitespace-pre-line md:text-[19px]">
              {coach.bio}
            </p>
          )}
          {coach.funFact && (
            <p className="text-[17px] text-brand-black/72 italic md:text-[19px]">
              {coach.funFact}
            </p>
          )}
          <div className="self-start">
            <Button href={fitcoScheduleUrl}>{labels.schedule}</Button>
          </div>
        </div>

        {/* ×: a white circle in the top right corner, over the photo on
            phones. */}
        <button
          type="button"
          onClick={onClose}
          aria-label={labels.close}
          className="absolute top-3.5 right-3.5 flex size-11 cursor-pointer items-center justify-center rounded-full bg-brand-white text-brand-black shadow-[0_2px_8px_rgba(0,0,0,0.15)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-black"
        >
          <svg
            viewBox="0 0 16 16"
            width="16"
            height="16"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <path d="M3 3l10 10M13 3L3 13" />
          </svg>
        </button>
      </div>
    </div>
  );
}
