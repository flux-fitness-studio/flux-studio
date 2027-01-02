// PhotoSwitcher: square photos shown one at a time. A swipe left shows the
// next one and a swipe right the previous one; a tap or click also shows the
// next one. It wraps around at both ends. No auto-slide (decided 12-04: the
// owner prefers still photos).
// - All photos are in the page, stacked, so a switch is instant. Only the
//   one on top is visible; the others are hidden from screen readers too
// - With one photo there's nothing to switch, so there's no button
// - The button's label ("Show the next photo") replaces what's inside it for
//   screen readers, so the photo on top's alt text is the button's
//   description (aria-describedby), read after the label. Keyboard and
//   screen-reader users press the button to go forward
// - A swipe is a finger move of at least SWIPE_MIN_PX that goes more sideways
//   than up or down, so scrolling the page never switches photos.
//   touch-action: pan-y leaves up-and-down scrolling to the browser
// - Some browsers send a click after a swipe; that click is ignored, or one
//   swipe would skip two photos
// - The dots under the photo show which one is on top (decoration only)
// Tests: PhotoSwitcher.test.tsx
"use client"; // useState, useRef and event handlers only work in the browser

import Image from "next/image";
import { useId, useRef, useState, type TouchEvent } from "react";

type Photo = { src: string; alt: string };

type PhotoSwitcherProps = {
  photos: Photo[];
  // What the button says to screen readers, in the page's language.
  nextLabel: string;
};

// How far (in pixels) a finger must move sideways to count as a swipe.
const SWIPE_MIN_PX = 50;

export function PhotoSwitcher({ photos, nextLabel }: PhotoSwitcherProps) {
  // Which photo is on top: 0 is the first.
  const [current, setCurrent] = useState(0);
  // A unique id for the hidden description, so two switchers on one page
  // never share one.
  const descriptionId = useId();
  // useRef, not useState: these don't change what's drawn, so changing them
  // shouldn't re-render.
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const justSwiped = useRef(false);
  const canSwitch = photos.length > 1;

  // step 1 = next, -1 = previous. Adding photos.length before % keeps the
  // result positive, so "previous" from the first photo is the last.
  function show(step: number) {
    setCurrent((current + step + photos.length) % photos.length);
  }

  function handleTouchStart(event: TouchEvent) {
    const touch = event.changedTouches[0];
    touchStart.current = { x: touch.clientX, y: touch.clientY };
    // A new touch: whatever the last swipe did is over.
    justSwiped.current = false;
  }

  function handleTouchEnd(event: TouchEvent) {
    const start = touchStart.current;
    touchStart.current = null;
    if (!start) return;
    const touch = event.changedTouches[0];
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    const isSwipe = Math.abs(dx) >= SWIPE_MIN_PX && Math.abs(dx) > Math.abs(dy);
    if (!isSwipe) return; // a tap or a scroll: the click (if any) handles it
    justSwiped.current = true;
    // Finger moved left (dx < 0): next photo, like pushing the page along.
    show(dx < 0 ? 1 : -1);
  }

  function handleClick() {
    if (justSwiped.current) {
      justSwiped.current = false;
      return;
    }
    show(1);
  }

  const frame = (
    <div className="relative aspect-square overflow-hidden rounded-2xl">
      {photos.map((photo, index) => (
        <Image
          key={photo.src}
          src={photo.src}
          alt={photo.alt}
          fill
          // Up to half the page wide on desktop, the full width on phones.
          sizes="(min-width: 768px) 50vw, 100vw"
          aria-hidden={index !== current || undefined}
          className={`object-cover transition-opacity duration-300 motion-reduce:transition-none ${
            index === current ? "opacity-100" : "opacity-0"
          }`}
        />
      ))}
    </div>
  );

  if (!canSwitch) return frame;

  return (
    <div className="flex flex-col items-center gap-4">
      <button
        type="button"
        aria-label={nextLabel}
        aria-describedby={descriptionId}
        onClick={handleClick}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        // A keyboard press is never the click after a swipe.
        onKeyDown={() => {
          justSwiped.current = false;
        }}
        className="w-full cursor-pointer touch-pan-y rounded-2xl"
      >
        {frame}
      </button>
      {/* hidden: not shown, and not read on its own (so it isn't read twice).
          Screen readers still read it as the button's description. */}
      <span id={descriptionId} hidden>
        {photos[current].alt}
      </span>
      <div aria-hidden="true" className="flex gap-2">
        {photos.map((photo, index) => (
          <span
            key={photo.src}
            className={`size-2 rounded-full ${
              index === current ? "bg-brand-black" : "bg-brand-sand"
            }`}
          />
        ))}
      </div>
    </div>
  );
}
