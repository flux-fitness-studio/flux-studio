// 7. Call to action: a closing band for travelers ("Visiting Puerto Escondido?
// Drop-ins welcome.") with two buttons: View schedule and See prices, to our
// own Schedule and Pricing pages (FLU-142/144), in the same tab.
// Back on the page since FLU-109: the floating "View schedule" button is gone,
// so this is the last chance to book before the Footer.
// - A studio photo, so the page doesn't end on text alone after the FAQ (12-21):
//   - Phones: across the whole screen, above the line. The buttons sit one
//     above the other, full width.
//   - Desktop: on the right, a square (the photo is a tall shot) of at most
//     448px (01-02: half the column, 600px, was bigger than it needs to be),
//     with the line and buttons on the left, all centred up and down. Inside the page's
//     1200px column, like every other section, so it doesn't run to the
//     edge of very wide screens. 48px of white under the band, so the photo
//     stops before the Footer (FLU-112).
// - White: sand is kept for the Footer
// - View schedule is filled (the main action), See prices is outlined
// - Visit us on top (VisitUs.tsx: the map, address, phone, hours, WhatsApp and
//   Get directions), when the page passes the Studio details (01-02). A web
//   developer's review moved the map here from About (the 3rd section), and
//   the owner's SEO doc ends the page with "Find us" and then the closing
//   call to action. It's inside this <section>, not a section of its own
//   between the FAQ and this one, so nothing can end up between the map and
//   the band. Phones (first): title, map, details, buttons, then the photo
//   across the screen, then the line and the Fitco buttons; one column, the
//   order a visitor scrolls. Desktop: Visit us across the 1200px column (map
//   left, details right), then the band. Between the map and the band, the
//   same gap as between any two sections (96px on phones, 192px on
//   desktop): a smaller gap put the photo right on top of the map (01-02).
//   No Studio details (the entry isn't published, or the Classes page, which
//   doesn't pass them): the band alone, as before.
// Not Section (ui/Section.tsx): its padding would keep the photo from reaching
// the edges of the screen on phones, and put space above the photo on desktop.
// The 1200px column and 40px margins are the same as Section's.

import Image from "next/image";
import { Button } from "@/components/ui/Button";
import type { Dictionary } from "@/lib/i18n";
import { VisitUs, type VisitUsProps } from "./VisitUs";

interface CallToActionProps {
  dict: Dictionary["callToAction"];
  // Where the buttons go: this language's Schedule and Pricing pages
  // ("/en/schedule", "/en/pricing").
  scheduleHref: string;
  pricesHref: string;
  // Visit us's text and the Studio details. Leave out for the band alone.
  visitUs?: VisitUsProps;
}

export function CallToAction({
  dict,
  scheduleHref,
  pricesHref,
  visitUs,
}: CallToActionProps) {
  return (
    // md:pb-section: 48px of white between the photo and the Footer on
    // desktop (FLU-112; 96px was too much, 12-24). Phones need none: the
    // text is last, with its own.
    <section className="bg-brand-white md:px-gutter-lg md:pb-section">
      {visitUs && <VisitUs {...visitUs} />}
      {/* Phones: the photo, then the text (flex-col). Desktop: two halves of
          the 1200px column, the same width as every other section. Under
          Visit us, a section's top padding first (48px phones, 96px
          desktop), so the map doesn't sit on the photo. Without Visit us the
          section above gives that space, as before. */}
      <div
        className={`flex flex-col md:mx-auto md:grid md:max-w-content md:grid-cols-2 ${visitUs ? "pt-section md:pt-section-lg" : ""}`}
      >
        {/* md:py-0: the photo is now the taller one, and the text is centred
            beside it, so padding here would only add white space. */}
        <div className="flex flex-col items-start gap-6 px-gutter py-section md:justify-center md:gap-8 md:px-0 md:py-0 md:pr-16">
          <p className="font-heading text-heading-3 md:text-heading-2">
            {dict.title}
          </p>
          {/* Phones: one above the other, both full width (they don't fit side
              by side). Desktop: in a row; flex-wrap moves See prices underneath
              when they don't fit (768px), instead of squeezing their text onto
              two lines. */}
          <div className="grid w-full gap-3 md:flex md:w-auto md:flex-wrap">
            <Button href={scheduleHref}>{dict.schedule}</Button>
            <Button href={pricesHref} variant="secondary">
              {dict.cta}
            </Button>
          </div>
        </div>
        {/* order-first: above the text on phones; after it (on the right) on
            desktop. Desktop: at most 448px wide (max-w-md), at the column's
            right edge (justify-self-end), centred up and down beside the
            text (self-center). The crop puts her head near the top (12-24):
            60% down on phones, 70% on desktop, so the square fits her whole
            body from head to mat. It's the same square, only smaller, so the
            crop still fits. sizes: the whole screen wide on phones; on
            desktop half the screen, but never more than 448px. */}
        <div className="relative order-first md:order-none md:w-full md:max-w-md md:self-center md:justify-self-end">
          <Image
            src="/images/about-studio-mirror.jpg"
            alt={dict.photoAlt}
            fill
            sizes="(min-width: 768px) min(50vw, 448px), 100vw"
            className="object-cover object-[center_60%] md:object-[center_70%]"
          />
          {/* The photo's smallest shape (padding in % is a share of the
              width): 4:3 on phones, a square on desktop (12-24). A wide box
              there showed only a strip of the tall photo, cutting through her
              legs; 4:5 was taller than needed. */}
          <div aria-hidden="true" className="pt-[75%] md:pt-[100%]" />
        </div>
      </div>
    </section>
  );
}
