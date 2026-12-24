"use client";
// ClassPicker: the Classes page's "Choose your class" cards (FLU-118, from
// Kanami's mock-up, docs/design/flux-classes-mockup.html, and sticky note).
// One 4:5 card per class: its card photo, the class name and category on top.
// - Each card is a real <button aria-expanded>: the first tap (or Enter)
//   opens it, the second closes it. A small round badge in the top right
//   corner shows a + while it's closed, turning into an × when it opens (the
//   mock-up's). Cards open on their own, not one at a time.
// - The button's name is the class name and category (aria-labelledby),
//   so screen readers don't start with the long photo alt text.
// - Open, the class's one-line card text and "See more ↓" (a link down to
//   its section on this page, #bike-and-beats, classSlug) fade up from the
//   bottom. The ↓ is an icon hidden from screen readers.
// - Closed, that text stays in the HTML: opacity-0 and pointer-events-none,
//   never removed or display: none. It's also inert, so Tab and screen
//   readers skip the invisible "See more ↓".
// - The photo's overlay is brand-black only: 25% at rest, 70% when open or
//   hovered. Hover only works on devices that can hover (Tailwind's hover
//   variants), so a tap on a phone doesn't leave a card dark.
// - Phones: one row you swipe sideways, each card 82% wide so the next one
//   peeks in, snapping into place. Desktop: 3 columns.
// "use client" because it remembers which cards are open.
// Tests: ClassPicker.test.tsx

import { useId, useState } from "react";
import Image from "next/image";
import { classSlug } from "@/lib/classSlug";
import type { ClassDetail } from "@/lib/sanity/classesPage";

type ClassPickerProps = {
  classes: ClassDetail[];
  // "Choose your class" and "See more" (the ↓ is drawn here), from the
  // dictionary.
  labels: { title: string; seeMore: string };
};

export function ClassPicker({ classes, labels }: ClassPickerProps) {
  return (
    <div className="flex flex-col gap-6">
      {/* An h2, styled as the mock-up's small centred label. */}
      <h2 className="text-center text-label font-bold uppercase tracking-label md:text-label-lg">
        {labels.title}
      </h2>
      {/* Phones: -mx-gutter lets the row reach the screen's edges, and
          scroll-px-gutter makes each card snap where the text starts. */}
      <ul className="-mx-gutter flex snap-x snap-mandatory scroll-px-gutter gap-3 overflow-x-auto px-gutter md:mx-0 md:grid md:grid-cols-3 md:gap-4 md:overflow-visible md:px-0">
        {classes.map((item) => (
          <ClassCard key={item.name} item={item} seeMore={labels.seeMore} />
        ))}
      </ul>
    </div>
  );
}

// The badge in the card's top right corner: a + that turns 45° into an ×
// when the card opens (300ms, at once with reduced motion). Decoration only:
// the button's aria-expanded already says whether it's open.
function ToggleBadge({ open }: { open: boolean }) {
  return (
    <span
      data-badge
      aria-hidden="true"
      className={`flex size-8 shrink-0 items-center justify-center rounded-full border border-brand-white/60 transition-transform duration-300 ease-out motion-reduce:transition-none ${
        open ? "rotate-45" : ""
      }`}
    >
      <svg
        viewBox="0 0 24 24"
        width="16"
        height="16"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      >
        <path d="M12 5v14M5 12h14" />
      </svg>
    </span>
  );
}

// The arrow after "See more": decoration, hidden from screen readers.
function DownArrow() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      width="14"
      height="14"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="ml-1.5 shrink-0"
    >
      <path d="M12 5v14M6 13l6 6 6-6" />
    </svg>
  );
}

function ClassCard({ item, seeMore }: { item: ClassDetail; seeMore: string }) {
  const [open, setOpen] = useState(false);
  // A unique id for the part the button opens (aria-controls).
  const panelId = useId();
  // The button's name: the class name and category (aria-labelledby).
  const nameId = useId();
  const categoryId = useId();

  return (
    <li className="relative w-[82%] shrink-0 snap-start md:w-auto">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-labelledby={`${nameId} ${categoryId}`}
        onClick={() => setOpen((isOpen) => !isOpen)}
        className="group relative flex aspect-4/5 w-full cursor-pointer flex-col overflow-hidden bg-brand-black p-6 text-left text-brand-white focus-visible:outline-brand-white focus-visible:-outline-offset-6 md:px-7"
      >
        <Image
          src={item.cardPhoto.src}
          alt={item.cardPhoto.alt}
          fill
          className="object-cover"
          sizes="(min-width: 768px) 33vw, 82vw"
        />
        {/* The dark layer, so the white text stays readable on any photo. */}
        <span
          data-overlay
          aria-hidden="true"
          className={`absolute inset-0 transition-colors duration-300 ease-out motion-reduce:transition-none ${
            open
              ? "bg-brand-black/70"
              : "bg-brand-black/25 group-hover:bg-brand-black/70"
          }`}
        />
        <span className="relative flex items-start justify-between gap-4">
          <span
            id={nameId}
            translate="no"
            className="text-2xl leading-tight font-bold tracking-[0.08em] uppercase"
          >
            {item.name}
          </span>
          <ToggleBadge open={open} />
        </span>
        <span
          aria-hidden="true"
          className="relative mt-3 block h-px bg-brand-white/60"
        />
        <span
          id={categoryId}
          className="relative mt-3 text-label font-bold tracking-label uppercase"
        >
          {item.category}
        </span>
      </button>
      {/* Over the bottom of the photo. Closed: faded out and inert, but
          still in the HTML. Taps go through to the card while it's closed. */}
      <div
        id={panelId}
        inert={!open}
        className={`absolute inset-x-6 bottom-6 flex flex-col items-start gap-2 text-brand-white transition duration-300 ease-out motion-reduce:translate-y-0 motion-reduce:transition-none md:inset-x-7 ${
          open
            ? "translate-y-0 opacity-100"
            : "pointer-events-none translate-y-2 opacity-0"
        }`}
      >
        <p className="font-medium md:text-body-lg">{item.cardText}</p>
        <a
          href={`#${classSlug(item.name)}`}
          className="inline-flex min-h-11 items-center text-label font-bold tracking-button text-brand-white uppercase underline underline-offset-6 hover:text-brand-sand"
        >
          {seeMore}
          <DownArrow />
        </a>
      </div>
    </li>
  );
}
