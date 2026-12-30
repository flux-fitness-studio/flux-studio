// WellnessHero: the top of the Wellness page (FLU-130 mock-up), on white.
// - The small label "Wellness at Flux · Feral Flow Holistic", the page's
//   heading (the only h1), the intro, and "Inside Flux Studio, La Punta": an
//   underlined link with a map pin to the studio on Google Maps
//   (studio.googleMapsUrl, site.ts), in a new tab (FLU-130 review, Kanami)
// - Book a treatment (Fresha, filled) and WhatsApp Feral Flow (outlined);
//   both open in a new tab (Button does that for outside links)
// - The photo: 4:5 with an arched top (ArchPhoto), on the right on desktop,
//   under the text on phones. Loaded straight away: it's the first big thing
//   on the page.
// - "Feral Flow" and the other kept names have translate="no" (keepNames).
//   Inside a Button, the label is wrapped in one <span>: Button is
//   inline-flex, and as separate flex items the space before "Feral Flow"
//   was dropped ("WHATSAPPFERAL FLOW", like ClassDetails on 12-23).
// Tests: WellnessHero.test.tsx

import { ArchPhoto } from "@/components/ui/ArchPhoto";
import { Button } from "@/components/ui/Button";
import { Heading } from "@/components/ui/Heading";
import { Section } from "@/components/ui/Section";
import { keepNames } from "@/lib/keepNames";
import type { WellnessPhoto } from "@/lib/sanity/wellnessPage";
import { studio } from "@/lib/site";

type Link = { href: string; label: string };

type WellnessHeroProps = {
  // From the dictionary.
  eyebrow: string;
  location: string;
  // From Sanity.
  title: string;
  intro: string;
  photo: WellnessPhoto;
  book: Link;
  whatsapp: Link;
};

export function WellnessHero({
  eyebrow,
  location,
  title,
  intro,
  photo,
  book,
  whatsapp,
}: WellnessHeroProps) {
  return (
    <Section>
      {/* Phones: one column, the text then the photo. Desktop: side by side,
          lined up in the middle. */}
      <div className="grid grid-cols-1 items-center gap-10 md:grid-cols-2 md:gap-12 lg:gap-16">
        <div className="flex flex-col items-start gap-5 md:gap-6">
          <p className="text-label font-bold tracking-label uppercase md:text-label-lg">
            {keepNames(eyebrow)}
          </p>
          <Heading level={1}>{keepNames(title)}</Heading>
          {/* whitespace-pre-line: keeps the line breaks typed in Sanity. */}
          <p className="whitespace-pre-line">{keepNames(intro)}</p>
          {/* min-h-11: a 44px tap target. The pin is decoration: the text
              says where it goes. */}
          <a
            href={studio.googleMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center gap-2 text-[17px] leading-[1.3] underline decoration-1 underline-offset-4 hover:decoration-2 md:text-[18px]"
          >
            <svg
              viewBox="0 0 24 24"
              width="18"
              height="18"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
              className="shrink-0"
            >
              <path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z" />
              <circle cx="12" cy="9.5" r="2.5" />
            </svg>
            {location}
          </a>
          <div className="mt-2 flex flex-wrap gap-3">
            <Button href={book.href}>{book.label}</Button>
            <Button href={whatsapp.href} variant="secondary">
              <span>{keepNames(whatsapp.label)}</span>
            </Button>
          </div>
        </div>
        <ArchPhoto
          src={photo.src}
          alt={photo.alt}
          // Half the 1200px column on desktop, the whole width on phones.
          sizes="(min-width: 1200px) 600px, (min-width: 768px) 50vw, 100vw"
          eager
        />
      </div>
    </Section>
  );
}
