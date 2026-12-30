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
// Tests: ArchPhoto.test.tsx

import Image from "next/image";

type ArchPhotoProps = {
  src: string;
  alt: string;
  // How wide it shows at each screen width, so the browser picks the right
  // size of the photo.
  sizes: string;
  eager?: boolean;
};

export function ArchPhoto({ src, alt, sizes, eager = false }: ArchPhotoProps) {
  return (
    <div className="relative aspect-4/5 w-full overflow-hidden rounded-[50%_50%_16px_16px/40%_40%_16px_16px] bg-brand-sand/55">
      <Image
        src={src}
        alt={alt}
        fill
        sizes={sizes}
        loading={eager ? "eager" : undefined}
        className="object-cover"
      />
    </div>
  );
}
