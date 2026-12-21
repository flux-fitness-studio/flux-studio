// 1. Hero: the first screen.
// - Full-screen photo of the studio with a dark overlay
// - The motto "Échale Mami Dale Papi" as the page's main heading (stays in
//   Spanish on both languages)
// - No tagline for now (it didn't look right). The text stays in the
//   dictionaries as hero.tagline in case we bring it back.
// - No button here: the main button ("Join Flux") is in the Header.
// - data-dark tells the chat button this section is dark.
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
    // next section never peeks out below the photo. +120px on phones: some show the
    // page behind their see-through bottom bar, which lvh doesn't count.
    <section
      data-dark
      // data-hero tells the Header to stay clear over the top half of this section
      data-hero
      className="relative flex min-h-[calc(100lvh+120px)] bg-brand-black text-brand-white md:min-h-lvh"
    >
      {/* fill + object-cover: the photo covers the whole section, cropped, not stretched.
          sizes: the photo is 1.42x as wide as it's tall, so on a tall phone it's really
          142% of the screen height wide. 100vw alone would load one too small (blurry).
          fetchPriority: tells the browser to load this before other things, like the video.
          object-[35%_20%]: phones show the person on the left.
          md:object-[center_24%]: wider screens show both, with their heads in view.
          transition: when the window crosses 768px (resizing it, or turning a phone
          sideways), the photo glides to its new spot over 0.7s instead of jumping.
          Not for visitors who asked their device for less motion. */}
      <Image
        src={image.src}
        alt={image.alt}
        fill
        loading="eager"
        fetchPriority="high"
        sizes="(min-width: 768px) max(100vw, 142lvh), calc(142lvh + 170px)"
        className="object-cover object-[35%_20%] transition-[object-position] duration-700 ease-in-out motion-reduce:transition-none md:object-[center_24%]"
      />
      {/* Dark overlay so the white text is readable on the photo. */}
      <div className="absolute inset-0 bg-brand-black/55" />
      {/* relative: keeps the text above the overlay.
          pt (phones): starts the motto 36% of the way down the photo, just below the
          face. It uses the photo's own height (100lvh + 120px), so the two always line up.
          md: on desktop the motto sits in the middle of the screen. */}
      <div className="relative flex w-full items-start justify-center px-gutter pt-[calc(36lvh+43px)] md:h-svh md:items-center md:px-gutter-lg md:pt-0">
        {/* block: each line of the motto is on its own line. The {" "} keeps a space
            between them for screen readers. Line 2 is brand sand.
            The motto is Spanish on every page, so:
            lang="es": screen readers say it with a Spanish voice, even on /en.
            translate="no": Chrome and Google Translate leave it as it is when a
            visitor translates the page (otherwise "Go for it, Mommy"). */}
        <Heading level={1} size="hero">
          <span className="block" lang="es" translate="no">
            {dict.motto[0]}
          </span>{" "}
          <span className="block text-brand-sand" lang="es" translate="no">
            {dict.motto[1]}
          </span>
        </Heading>
      </div>
    </section>
  );
}
