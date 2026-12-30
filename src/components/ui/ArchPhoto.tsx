// ArchPhoto: a tall photo (4:5) with an arched top and slightly rounded
// bottom corners, the Wellness page's photo shape (FLU-130 mock-up:
// border-radius: 50% 50% 16px 16px / 40% 40% 16px 16px).
// - Fills its column's width; next/image `fill` with object-cover, so the
//   photo (already cut to 4:5 around its hotspot, portraitPhotoUrl) fills
//   the arch
// - Light sand behind it while the photo loads, like the coach cards
// - eager: for the photo at the top of the page (the hero), so the browser
//   loads it straight away instead of waiting (next/image's docs suggest
//   loading="eager" over preload)
// - zoomOnHover (the treatments, not the hero; Kanami's "Wellness with
//   motion" board, approved 12-30): the photo grows to 103% over 700ms
//   (ease-out) while the pointer is over it. The arch itself stays still: no
//   lift, no shadow, only the photo moves inside it (overflow-hidden clips
//   it). Tailwind's hover only applies on screens that can hover, so a tap
//   on a phone doesn't leave it zoomed. Never with reduced motion.
//   isolate: keeps the rounded corners clipping the photo while it scales
//   (some browsers let a scaling photo spill past the corners otherwise).
// Tests: ArchPhoto.test.tsx

import Image from "next/image";

type ArchPhotoProps = {
  src: string;
  alt: string;
  // How wide it shows at each screen width, so the browser picks the right
  // size of the photo.
  sizes: string;
  eager?: boolean;
  zoomOnHover?: boolean;
};

// The photo's slow zoom on hover. scale-100 with reduced motion: Tailwind's
// scale is its own CSS property (scale), which transform-none wouldn't undo.
// Full class names on purpose: Tailwind only finds classes written out.
const zoomClasses =
  "transition-transform duration-700 ease-out group-hover/arch:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover/arch:scale-100";

export function ArchPhoto({
  src,
  alt,
  sizes,
  eager = false,
  zoomOnHover = false,
}: ArchPhotoProps) {
  return (
    <div
      className={`relative aspect-4/5 w-full overflow-hidden rounded-[50%_50%_16px_16px/40%_40%_16px_16px] bg-brand-sand/55 ${
        zoomOnHover ? "group/arch isolate" : ""
      }`}
    >
      <Image
        src={src}
        alt={alt}
        fill
        sizes={sizes}
        loading={eager ? "eager" : undefined}
        className={`object-cover ${zoomOnHover ? zoomClasses : ""}`}
      />
    </div>
  );
}
