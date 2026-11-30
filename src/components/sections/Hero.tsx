// 1. Hero: the first screen.
// - Full-screen photo of the studio with a dark overlay
// - The motto "Échale Mami Dale Papi" as the page's main heading (stays in
//   Spanish on both languages)
// - No tagline for now (it didn't look right). The text stays in the
//   dictionaries as hero.tagline in case we bring it back.
// - The main button ("Book a class") is FloatingButton, in components/layout.
//   data-dark tells it this section is dark.
// Tests to write first: Hero.test.tsx

import Image from "next/image";
import { Heading } from "@/components/ui/Heading";
import type { Dictionary } from "@/lib/i18n";

interface HeroProps {
  dict: Dictionary["hero"];
  // The photo comes in as a prop because it moves to Sanity later.
  image: { src: string; alt: string };
}

export function Hero({ dict, image }: HeroProps) {
  return (
    // relative: lets the photo (fill) and the overlay sit inside this section.
    // bg-brand-black: without it, the overlay on the white page looks gray until the
    // photo loads.
    // min-h-lvh: the tallest the screen gets on phones (browser bars hidden), so the
    // next section never peeks out below the photo.
    <section
      data-dark
      className="relative flex min-h-lvh bg-brand-black text-brand-white"
    >
      {/* fill + object-cover: the photo covers the whole section, cropped, not stretched.
          sizes: the photo is 1.42x as wide as it's tall, so on a tall phone it's really
          142% of the screen height wide. 100vw alone would load one too small (blurry).
          fetchPriority: tells the browser to load this before other things, like the video.
          object-[35%_20%]: phones show the person on the left.
          md:object-[center_24%]: wider screens show both, with their heads in view. */}
      <Image
        src={image.src}
        alt={image.alt}
        fill
        loading="eager"
        fetchPriority="high"
        sizes="max(100vw, 142lvh)"
        className="object-cover object-[35%_20%] md:object-[center_24%]"
      />
      {/* Dark overlay so the white text is readable on the photo. */}
      <div className="absolute inset-0 bg-brand-black/55" />
      {/* relative: keeps the text above the overlay.
          pb-[120px] (phones): moves the motto up a little, below the face.
          h-svh: the part of the screen that's always visible on phones, so the motto
          doesn't move down with the taller photo.
          md:pb-0: on desktop the motto sits in the middle of the screen. */}
      <div className="relative flex h-svh w-full items-center justify-center px-gutter pb-[120px] md:px-gutter-lg md:pb-0">
        {/* block: each line of the motto is on its own line. The {" "} keeps a space
            between them for screen readers. Line 2 is brand sand. */}
        <Heading level={1} size="hero">
          <span className="block">{dict.motto[0]}</span>{" "}
          <span className="block text-brand-sand">{dict.motto[1]}</span>
        </Heading>
      </div>
    </section>
  );
}
