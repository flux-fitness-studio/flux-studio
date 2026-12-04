// PhotoSwitcher: square photos shown one at a time; a tap or click shows the
// next one, and after the last it goes back to the first. No auto-slide
// (decided 12-04: the owner prefers still photos).
// - All photos are in the page, stacked, so a tap switches instantly. Only the
//   one on top is visible; the others are hidden from screen readers too
// - With one photo there's nothing to switch, so there's no button
// - The button's label ("Show the next photo") replaces what's inside it for
//   screen readers, so the photo on top's alt text is the button's
//   description (aria-describedby), read after the label
// - The dots under the photo show which one is on top (decoration only)
// Tests: PhotoSwitcher.test.tsx
"use client"; // useState and onClick only work in the browser

import Image from "next/image";
import { useId, useState } from "react";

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
  const canSwitch = photos.length > 1;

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
        // % photos.length: after the last photo, back to 0 (the first).
        onClick={() => setCurrent((current + 1) % photos.length)}
        className="w-full cursor-pointer rounded-2xl"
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
