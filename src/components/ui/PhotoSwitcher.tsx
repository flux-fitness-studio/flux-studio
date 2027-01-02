// PhotoSwitcher: square photos in a sideways strip, one at a time, like an
// Instagram carousel. On a phone the photo follows the finger and the next one
// slides in from the side; a tap or a dot slides to a photo. No auto-slide
// (decided 12-04: the owner prefers still photos).
// - The strip is a CSS scroll-snap container, so the browser does the swipe
//   (finger-following, momentum, snapping to a whole photo, and vertical page
//   scroll still working). snap-always: a fast flick moves one photo, not two
// - The scrollbar is hidden, so desktop shows no sideways bar
// - Which photo is on top comes from the scroll position (onScroll), so the
//   dots and the screen-reader text follow the finger
// - A tap anywhere on the photo slides to the next one, and after the last it
//   goes back to the first. Browsers don't send a click after a swipe
// - A tap or dot slides smoothly (scroll-smooth); with reduced motion it
//   jumps straight there (motion-reduce:scroll-auto)
// - With one photo there's nothing to switch, so there are no buttons
// - The button's label ("Show the next photo") replaces what's inside it for
//   screen readers, so the photo on top's alt text is the button's
//   description (aria-describedby), read after the label
// - The dots are buttons too, named by their photo's alt text, with
//   aria-current on the one on top, so keyboard users can jump to any photo
// Tests: PhotoSwitcher.test.tsx
"use client"; // useState, useRef and event handlers only work in the browser

import Image from "next/image";
import { useId, useRef, useState } from "react";

type Photo = { src: string; alt: string };

type PhotoSwitcherProps = {
  photos: Photo[];
  // What the button says to screen readers, in the page's language.
  nextLabel: string;
};

export function PhotoSwitcher({ photos, nextLabel }: PhotoSwitcherProps) {
  // Which photo is on top: 0 is the first.
  const [current, setCurrent] = useState(0);
  // A unique id for the hidden description, so two switchers on one page
  // never share one.
  const descriptionId = useId();
  // The strip element, so a tap or dot can scroll it.
  const stripRef = useRef<HTMLDivElement>(null);

  // Every photo is as wide as the strip, so photo N starts N widths in.
  // No "behavior" here: the strip's CSS picks smooth or instant.
  function scrollToPhoto(index: number) {
    const strip = stripRef.current;
    if (!strip) return;
    strip.scrollTo({ left: index * strip.clientWidth });
  }

  // Runs during a swipe too: the photo that fills most of the frame is on
  // top (Math.round), and min keeps it inside the list.
  function handleScroll() {
    const strip = stripRef.current;
    if (!strip || strip.clientWidth === 0) return;
    const index = Math.round(strip.scrollLeft / strip.clientWidth);
    setCurrent(Math.min(Math.max(index, 0), photos.length - 1));
  }

  const slides = photos.map((photo, index) => (
    <div
      key={photo.src}
      className="relative aspect-square w-full shrink-0 snap-center snap-always"
    >
      <Image
        src={photo.src}
        alt={photo.alt}
        fill
        // Up to half the page wide on desktop, the full width on phones.
        sizes="(min-width: 768px) 50vw, 100vw"
        aria-hidden={index !== current || undefined}
        className="object-cover"
      />
    </div>
  ));

  if (photos.length < 2) {
    return <div className="overflow-hidden rounded-2xl">{slides}</div>;
  }

  return (
    <div className="flex flex-col items-center gap-4">
      <button
        type="button"
        aria-label={nextLabel}
        aria-describedby={descriptionId}
        // % photos.length: after the last photo, back to 0 (the first).
        onClick={() => scrollToPhoto((current + 1) % photos.length)}
        className="block w-full cursor-pointer rounded-2xl"
      >
        <div
          ref={stripRef}
          onScroll={handleScroll}
          className="flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain scroll-smooth rounded-2xl [scrollbar-width:none] motion-reduce:scroll-auto [&::-webkit-scrollbar]:hidden"
        >
          {slides}
        </div>
      </button>
      {/* hidden: not shown, and not read on its own (so it isn't read twice).
          Screen readers still read it as the button's description. */}
      <span id={descriptionId} hidden>
        {photos[current].alt}
      </span>
      <div className="flex">
        {photos.map((photo, index) => (
          // p-2 around a small dot: a bigger area to tap than the dot itself.
          <button
            key={photo.src}
            type="button"
            aria-label={photo.alt}
            aria-current={index === current || undefined}
            onClick={() => scrollToPhoto(index)}
            className="cursor-pointer p-2"
          >
            <span
              className={`block size-2 rounded-full ${
                index === current ? "bg-brand-black" : "bg-brand-sand"
              }`}
            />
          </button>
        ))}
      </div>
    </div>
  );
}
