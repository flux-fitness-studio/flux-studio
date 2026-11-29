// 1. Hero: the first screen.
// - Full-screen photo of the studio with a dark overlay
// - The motto "Échale mami, dale papi" as the page's main heading (stays in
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
    // text-brand-white/85: white at 85%, a softer off-white like the BLOK site.
    <section className="relative flex min-h-svh text-brand-white/85">
      {/* fill + object-cover: the photo covers the whole section, cropped, not stretched.
          object-[center_20%]: on wide screens, keep the top of the photo (her face) in view. */}
      <Image
        src={image.src}
        alt={image.alt}
        fill
        loading="eager"
        sizes="100vw"
        className="object-cover object-[center_20%]"
      />
      {/* Dark overlay so the white text is readable on the photo. */}
      <div className="absolute inset-0 bg-brand-black/50" />
      {/* relative: keeps the text above the overlay.
          flex-col + items-center + text-center: everything is centered, like the BLOK site.
          w-full: the content spans the whole width, so "center" means the middle of the screen. */}
      <div className="relative flex w-full flex-col items-center px-gutter pb-section text-center md:px-gutter-lg md:pb-section-lg">
        {/* flex-1: takes up all the spare height above the button, so the button is
            pushed to the bottom. The motto is centered in that space, which puts it a
            little above the middle of the screen (on purpose: it looks more centered). */}
        <div className="flex flex-1 items-center">
          <Heading level={1}>{dict.motto}</Heading>
        </div>
        <Button href={fitcoScheduleUrl} tone="light">
          {dict.cta}
        </Button>
      </div>
    </section>
  );
}
