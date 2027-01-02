// ClassDetails: the Classes page's sections, one per class (FLU-118, from
// Kanami's mock-up, docs/design/flux-classes-mockup.html).
// - Each class's id is its slug (classSlug), so the "See more ↓" links and
//   the Home page's class cards land on it (#bike-and-beats). The id sits on
//   the wrapper around the sand line and the section, with scroll-mt-16
//   md:scroll-mt-20: the fixed Header's height (64px, 80px from md), so a
//   jump stops just below the Header instead of under it.
// - Inside: the class name (an h2, never translated), its category and length
//   ("45 min", only when durationMinutes is set in Sanity), the description,
//   "Who it's for" (an h3, between sand lines) and a Book button
// - A sand line above each section, inside the 1200px column (the same
//   gutters and max-w-content as Section), like the page's top line
// - Book goes to our Schedule page for every class (bookHref, FLU-142), in
//   the same tab; Fitco only opens from there
// - Phones: the photo, then the text. Desktop: side by side, the photo
//   switching sides from one class to the next (left, right, left…). The
//   photos are 4:5, like the cards.
// Tests: ClassDetails.test.tsx

import Image from "next/image";
import { Button } from "@/components/ui/Button";
import { Heading } from "@/components/ui/Heading";
import { Section } from "@/components/ui/Section";
import { classSlug } from "@/lib/classSlug";
import type { ClassDetail } from "@/lib/sanity/classesPage";

type ClassDetailsProps = {
  classes: ClassDetail[];
  // From the dictionary: "Who it's for", "Book" (before the class name) and
  // "min" (after the length).
  labels: { whoFor: string; book: string; minutes: string };
  // Where Book goes: this language's Schedule page ("/en/schedule").
  bookHref: string;
};

export function ClassDetails({ classes, labels, bookHref }: ClassDetailsProps) {
  // "Book " with its space, built outside the JSX (the lint rule only allows
  // dictionary text there). In the button it's wrapped in one <span> with the
  // class name: Button is inline-flex, and as two flex items the space was
  // dropped ("BOOKBIKE & BEATS", found live 12-23).
  const bookLabel = `${labels.book} `;
  return (
    <>
      {classes.map((item, index) => {
        const length =
          item.durationMinutes === undefined
            ? null
            : `${item.durationMinutes} ${labels.minutes}`;
        return (
          <div
            key={item.name}
            id={classSlug(item.name)}
            className="scroll-mt-16 md:scroll-mt-20"
          >
            <div aria-hidden="true" className="px-gutter md:px-gutter-lg">
              <div className="mx-auto h-px max-w-content bg-brand-sand" />
            </div>
            <Section>
              <div className="grid grid-cols-1 items-center gap-8 md:grid-cols-2 md:gap-12 lg:gap-16">
                {/* Every other class has its photo on the right on desktop. */}
                <div
                  className={`relative aspect-4/5 w-full ${
                    index % 2 === 1 ? "md:order-last" : ""
                  }`}
                >
                  <Image
                    src={item.sectionPhoto.src}
                    alt={item.sectionPhoto.alt}
                    fill
                    className="object-cover"
                    sizes="(min-width: 1200px) 600px, (min-width: 768px) 50vw, 100vw"
                  />
                </div>
                <div className="flex flex-col items-start gap-4 md:gap-6">
                  <p className="flex flex-wrap gap-2 text-label font-bold uppercase tracking-label md:text-label-lg">
                    <span>{item.category}</span>
                    {length && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{length}</span>
                      </>
                    )}
                  </p>
                  <Heading>
                    <span translate="no">{item.name}</span>
                  </Heading>
                  <p>{item.description}</p>
                  <div className="flex w-full flex-col gap-2 border-y border-brand-sand py-5">
                    <Heading level={3}>{labels.whoFor}</Heading>
                    <p>{item.whoFor}</p>
                  </div>
                  <Button href={bookHref}>
                    <span>
                      {bookLabel}
                      <span translate="no">{item.name}</span>
                    </span>
                  </Button>
                </div>
              </div>
            </Section>
          </div>
        );
      })}
    </>
  );
}
