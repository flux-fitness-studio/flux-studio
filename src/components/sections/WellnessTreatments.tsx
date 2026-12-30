// WellnessTreatments: the Wellness page's treatment sections, one per
// treatment in Sanity, in the Studio's order (FLU-130 mock-up).
// - A sand line between treatments, inside the 1200px column (like
//   ClassDetails). None above the first: it sits right under the sand strip
//   (FLU-130 review, Kanami).
// - Phones: the photo, then the text. Desktop: side by side, the photo
//   switching sides from one treatment to the next (left, right, left…).
//   Photos are 4:5 with an arched top (ArchPhoto).
// - Motion (Kanami's "Wellness with motion" board, approved 12-30; BRAND.md):
//   each photo zooms slightly while hovered (ArchPhoto zoomOnHover), and each
//   treatment fades up 16px as it's scrolled into view, once, the photo
//   first and the text 150ms after (RevealOnScroll). Everything is visible
//   without JavaScript, and nothing moves with reduced motion.
// - Each has its heading (an h2) and paragraph, and a Book button to Fresha
//   (filled, new tab). The mock-up's labels: "Book a facial" for Holistic
//   Facials, "Book brows or waxing" for Waxing, Threading and Eyebrows, and
//   "Book a treatment" for the rest (picked by the English heading, so a
//   renamed or new treatment gets "Book a treatment")
// - A partner's treatment (Synergy Nutrition): the small label above the
//   heading, their quote in italics with a thin sand line on its left, the
//   name (in capitals) and credentials (as typed) under it, and two outlined buttons to the
//   partner's own WhatsApp (filled, the main action) and Instagram
//   (outlined), never Feral Flow's or Flux's. "Synergy" on the WhatsApp
//   button has translate="no" too
// - Brand and people's names have translate="no" (keepNames)
// Tests: WellnessTreatments.test.tsx

import { ArchPhoto } from "@/components/ui/ArchPhoto";
import { Button } from "@/components/ui/Button";
import { Heading } from "@/components/ui/Heading";
import { RevealOnScroll } from "@/components/ui/RevealOnScroll";
import {
  revealClasses,
  revealLaterClasses,
} from "@/components/ui/revealClasses";
import { Section } from "@/components/ui/Section";
import { keepNames } from "@/lib/keepNames";
import type { Treatment } from "@/lib/sanity/wellnessPage";

type WellnessTreatmentsProps = {
  treatments: Treatment[];
  freshaUrl: string;
  // From the dictionary.
  labels: {
    book: string; // "Book a treatment"
    bookFacial: string;
    bookBrows: string;
    whatsappSynergy: string;
    instagram: string;
  };
};

// The treatments with their own Book label, by English heading (the same in
// both languages' pages).
const bookLabelKeys: Record<string, "bookFacial" | "bookBrows"> = {
  "Holistic Facials": "bookFacial",
  "Waxing, Threading and Eyebrows": "bookBrows",
};

// "Shawna Barker, BSc., R.H.N.": the name in capitals, like the mock-up,
// and the credentials exactly as typed (all capitals would turn "BSc." into
// "BSC.").
function credit(text: string) {
  const comma = text.indexOf(",");
  if (comma === -1) return <span className="uppercase">{text}</span>;
  return (
    <>
      <span className="uppercase">{text.slice(0, comma)}</span>
      {text.slice(comma)}
    </>
  );
}

export function WellnessTreatments({
  treatments,
  freshaUrl,
  labels,
}: WellnessTreatmentsProps) {
  return (
    <>
      {treatments.map((treatment, index) => {
        const { partner } = treatment;
        const bookKey = bookLabelKeys[treatment.englishTitle];
        return (
          <div key={treatment.key}>
            {index > 0 && (
              <div aria-hidden="true" className="px-gutter md:px-gutter-lg">
                <div className="mx-auto h-px max-w-content bg-brand-sand" />
              </div>
            )}
            <Section>
              <RevealOnScroll className="grid grid-cols-1 items-center gap-8 md:grid-cols-2 md:gap-12 lg:gap-16">
                {/* Every other treatment has its photo on the right on
                    desktop. */}
                <div
                  className={`${revealClasses} ${
                    index % 2 === 1 ? "md:order-last" : ""
                  }`}
                >
                  <ArchPhoto
                    src={treatment.photo.src}
                    alt={treatment.photo.alt}
                    sizes="(min-width: 1200px) 600px, (min-width: 768px) 50vw, 100vw"
                    zoomOnHover
                  />
                </div>
                <div
                  className={`flex flex-col items-start gap-4 md:gap-6 ${revealLaterClasses}`}
                >
                  {partner && (
                    <p className="text-label font-bold tracking-label uppercase md:text-label-lg">
                      {keepNames(partner.label)}
                    </p>
                  )}
                  <Heading>{keepNames(treatment.title)}</Heading>
                  {/* whitespace-pre-line: keeps the line breaks typed in
                      Sanity. */}
                  <p className="whitespace-pre-line">
                    {keepNames(treatment.text)}
                  </p>
                  {partner?.quote && (
                    <figure className="flex flex-col gap-3 border-l-2 border-brand-sand pl-5">
                      <blockquote className="whitespace-pre-line italic">
                        <p>{keepNames(partner.quote)}</p>
                      </blockquote>
                      {partner.credit && (
                        <figcaption
                          translate="no"
                          className="text-label font-bold tracking-label md:text-label-lg"
                        >
                          {credit(partner.credit)}
                        </figcaption>
                      )}
                    </figure>
                  )}
                  {partner ? (
                    <div className="mt-2 flex flex-wrap gap-3">
                      {/* One <span>: Button is inline-flex, and as separate
                          flex items the space before "Synergy" would be
                          dropped (like WellnessHero's WhatsApp button). */}
                      <Button href={partner.whatsappUrl}>
                        <span>{keepNames(labels.whatsappSynergy)}</span>
                      </Button>
                      {partner.instagramUrl && (
                        <Button href={partner.instagramUrl} variant="secondary">
                          {labels.instagram}
                        </Button>
                      )}
                    </div>
                  ) : (
                    <div className="mt-2">
                      <Button href={freshaUrl}>
                        {bookKey ? labels[bookKey] : labels.book}
                      </Button>
                    </div>
                  )}
                </div>
              </RevealOnScroll>
            </Section>
          </div>
        );
      })}
    </>
  );
}
