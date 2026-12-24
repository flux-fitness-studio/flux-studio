// 7. Call to action: a closing band for travelers ("Visiting Puerto Escondido?
// Drop-ins welcome.") with two buttons to Fitco: View schedule and See prices.
// Back on the page since FLU-109: the floating "View schedule" button is gone,
// so this is the last chance to book before the Footer.
// - A studio photo, so the page doesn't end on text alone after the FAQ (12-21):
//   - Phones: across the whole screen, above the line. The buttons sit one
//     above the other, full width.
//   - Desktop: on the right, a 4:5 portrait (the photo is a tall shot), with
//     the line and buttons on the left, centred beside it. Inside
//     the page's 1200px column, like every other section, so it doesn't run
//     to the edge of very wide screens. White space under the band (the same
//     as above the text), so the photo stops before the Footer (FLU-112).
// - White: sand is kept for the Footer
// - View schedule is filled (the main action), See prices is outlined
// Fitco links open in a new browser tab. Button does this for any outside link.
// Not Section (ui/Section.tsx): its padding would keep the photo from reaching
// the edges of the screen on phones, and put space above the photo on desktop.
// The 1200px column, 40px margins and desktop bottom space are Section's.

import Image from "next/image";
import { Button } from "@/components/ui/Button";
import type { Dictionary } from "@/lib/i18n";
import { fitcoPackagesUrl, fitcoScheduleUrl } from "@/lib/site";

interface CallToActionProps {
  dict: Dictionary["callToAction"];
}

export function CallToAction({ dict }: CallToActionProps) {
  return (
    // md:pb-section-lg: white space between the photo and the Footer on
    // desktop (FLU-112). Phones need none: the text is last, with its own.
    <section className="bg-brand-white md:px-gutter-lg md:pb-section-lg">
      {/* Phones: the photo, then the text (flex-col). Desktop: two halves of
          the 1200px column, the same width as every other section. */}
      <div className="flex flex-col md:mx-auto md:grid md:max-w-content md:grid-cols-2">
        <div className="flex flex-col items-start gap-6 px-gutter py-section md:justify-center md:gap-8 md:px-0 md:py-section-lg md:pr-16">
          <p className="font-heading text-heading-3 md:text-heading-2">
            {dict.title}
          </p>
          {/* Phones: one above the other, both full width (they don't fit side
              by side). Desktop: in a row; flex-wrap moves See prices underneath
              when they don't fit (768px), instead of squeezing their text onto
              two lines. */}
          <div className="grid w-full gap-3 md:flex md:w-auto md:flex-wrap">
            <Button href={fitcoScheduleUrl}>{dict.schedule}</Button>
            <Button href={fitcoPackagesUrl} variant="secondary">
              {dict.cta}
            </Button>
          </div>
        </div>
        {/* order-first: above the text on phones; after it (on the right) on
            desktop. The crop puts her head near the top (12-24): 60% down on
            phones; the bottom of the photo on desktop, where the 4:5 box
            shows most of it, so that's as high as her head goes. sizes: the
            whole screen wide on phones; on desktop half the screen, but never
            more than half the 1200px column. */}
        <div className="relative order-first md:order-none">
          <Image
            src="/images/about-studio-mirror.jpg"
            alt={dict.photoAlt}
            fill
            sizes="(min-width: 768px) min(50vw, 600px), 100vw"
            className="object-cover object-[center_60%] md:object-bottom"
          />
          {/* The photo's smallest shape (padding in % is a share of the
              width): 4:3 on phones, 4:5 on desktop (12-24). A wide box there
              showed only a strip of the tall photo, cutting through her legs.
              It can still grow taller to match the text if the text is
              taller; aspect-[4/5] would stop it and leave a white gap under
              the photo, beside the text. */}
          <div aria-hidden="true" className="pt-[75%] md:pt-[125%]" />
        </div>
      </div>
    </section>
  );
}
