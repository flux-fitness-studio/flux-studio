// 1. Hero: the first screen.
// - Full-screen photo of the studio with a dark overlay
// - The motto "Échale mami, dale papi" as the page's main heading (stays in
//   Spanish on both languages)
// - A short tagline in the current language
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
    <section className="relative flex min-h-svh items-center text-brand-white">
      {/* fill + object-cover: the photo covers the whole section, cropped, not stretched. */}
      <Image
        src={image.src}
        alt={image.alt}
        fill
        loading="eager"
        sizes="100vw"
        className="object-cover object-center"
      />
      {/* Dark overlay so the white text is readable on the photo. */}
      <div className="absolute inset-0 bg-brand-black/50" />
      {/* relative: keeps the text above the overlay. */}
      <div className="relative px-gutter md:px-gutter-lg">
        <Heading level={1}>{dict.motto}</Heading>
        <p>{dict.tagline}</p>
        <Button href={fitcoScheduleUrl} tone="light">
          {dict.cta}
        </Button>
      </div>
    </section>
  );
}
