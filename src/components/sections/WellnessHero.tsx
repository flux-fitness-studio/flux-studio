// WellnessHero: the top of the Wellness page (FLU-130 mock-up), on white.
// - The small label "Wellness at Flux · Feral Flow Holistic", the page's
//   heading (the only h1), the intro, and the "Inside Flux Studio, La Punta"
//   badge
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
          <p className="rounded-full border border-brand-black px-4 py-1.5 text-[17px] leading-[1.3] md:text-[18px]">
            {location}
          </p>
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
