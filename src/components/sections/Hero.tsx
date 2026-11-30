// 1. Hero: the first screen.
// - Full-screen photo of the studio with a dark overlay
// - The motto "Échale Mami Dale Papi" as the page's main heading (stays in
//   Spanish on both languages)
// - No tagline for now (it didn't look right). The text stays in the
//   dictionaries as hero.tagline in case we bring it back.
// - The main button: "Book a class", linking to the Fitco schedule
//   (the link lives in src/lib/site.ts)
// Fitco links (booking and payment) open in a new browser tab. Button already
// does this for any outside link, so there's nothing to add here.
// Tests to write first: Hero.test.tsx

import Image from "next/image";
import { Heading } from "@/components/ui/Heading";
import { Button } from "@/components/ui/Button";
import { fitcoScheduleUrl } from "@/lib/site";
import type { Dictionary } from "@/lib/i18n";

interface HeroProps {
  dict: Dictionary["hero"];
  // The photo comes in as a prop because it moves to Sanity later.
  image: { src: string; alt: string };
}

export function Hero({ dict, image }: HeroProps) {
  return (
    // relative: lets the photo (fill) and the overlay sit inside this section.
    <section className="relative flex min-h-svh text-brand-white">
      {/* fill + object-cover: the photo covers the whole section, cropped, not stretched.
          sizes: the photo is 1.42x as wide as it's tall, so on a tall phone it's really
          142% of the screen height wide. 100vw alone would load one too small (blurry).
          object-[35%_20%]: phones show the person on the left.
          md:object-[center_24%]: wider screens show both, with their heads in view. */}
      <Image
        src={image.src}
        alt={image.alt}
        fill
        loading="eager"
        sizes="max(100vw, 142svh)"
        className="object-cover object-[35%_20%] md:object-[center_24%]"
      />
      {/* Dark overlay so the white text is readable on the photo. */}
      <div className="absolute inset-0 bg-brand-black/55" />
      {/* relative: keeps the text above the overlay.
          flex-col + items-center: the motto and button are centered, like the BLOK site.
          md:pt-[90px]: matches the space the button takes at the bottom (64px + 26px),
          so on desktop the motto sits in the middle of the screen, below the faces. */}
      <div className="relative flex w-full flex-col items-center px-gutter pb-section md:px-gutter-lg md:pt-[90px] md:pb-[26px]">
        {/* flex-1: takes up the spare height, so the button is pushed to the bottom. */}
        <div className="flex flex-1 items-center">
          {/* block: each line of the motto is on its own line. The {" "} keeps a space
              between them for screen readers. Line 2 is brand sand. */}
          <Heading level={1} size="hero">
            <span className="block">{dict.motto[0]}</span>{" "}
            <span className="block text-brand-sand">{dict.motto[1]}</span>
          </Heading>
        </div>
        <Button href={fitcoScheduleUrl} tone="light" size="large">
          {dict.cta}
        </Button>
      </div>
    </section>
  );
}
