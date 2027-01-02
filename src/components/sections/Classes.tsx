// Classes: 2-column BLOK London-inspired layout with square class cards sliding
// in a marquee carousel at the Marquee's default pace (same as Coaches).
//
// Phones: title, intro and "Explore all classes" first, then the carousel (like
// the rest of the site).
// The text comes first in the code too, so screen readers and Tab follow the
// same order; md:order-first moves the carousel back to the left on desktop.
//
// Left column (stacked second on mobile): Full-frame square marquee carousel with
// each class card filling the frame. The frame fits its grid column (up to 448px,
// 512px on large screens) and is a container, so each card is 100cqw: the frame's
// width. Plain w-full on a card would collapse inside Marquee's flex strip, whose
// width comes from the cards themselves. Sharp square corners (no rounded),
// class names centered and bold uppercase on top of photos (text-2xl sm:text-3xl lg:text-4xl).
// The photos come from Sanity already square, cut around the hotspot Charlotte
// sets in the Studio. Right column (stacked first on mobile): Title, intro text
// and "Explore all classes", vertically centered next to the carousel. No label
// and no description per FLU-46.
// Each card links to its class's section on the Classes page
// (/en/classes#bike-and-beats, FLU-118; classSlug), in the same tab, but only
// when that class has a section there (sectionSlugs). Otherwise (the page
// isn't published, or the class isn't complete in Sanity) the card is a plain
// <div> with the same look, so it never leads to a 404 or a missing section.
// "Explore all classes" (FLU-128): a button to the Classes page, under the
// intro, on the left at its own width (self-start). It used to be centred
// under the carousel; nothing else on the site is centred, so it moved to the
// text (01-02). Only when page.tsx
// passes `link`, which it does once the Classes page is published
// (getClassesPage), so it never leads to "page not found".
// Respects prefers-reduced-motion by becoming a keyboard-scrollable region.
//
// Props: { content } from getClasses (src/lib/sanity/classes.ts): the title,
// intro, and one card { name, src, alt } per photo; locale ("en" or "es") for
// the card links; sectionSlugs, the classes with a section on the Classes
// page ([] while it isn't published).

import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { Marquee } from "@/components/ui/Marquee";
import { Heading } from "@/components/ui/Heading";
import { Section } from "@/components/ui/Section";
import { classSlug } from "@/lib/classSlug";
import type { ClassesContent } from "@/lib/sanity/classes";

// Each card: a square the frame's width (100cqw), linked or not.
const cardClasses = "relative block aspect-square w-[100cqw] shrink-0";

type ClassesProps = {
  content: ClassesContent;
  locale: string; // "en" or "es", for the links to the Classes page
  // The slugs of the classes with a section on the Classes page
  // (getClassesPage); [] while the page isn't published.
  sectionSlugs: string[];
  // The tiny pause button's labels (dict.motion), passed on to the Marquee.
  pauseLabels?: { pause: string; play: string };
  // "Explore all classes" and /en/classes. Left out: no button.
  link?: { href: string; label: string };
};

export function Classes({
  content,
  locale,
  sectionSlugs,
  pauseLabels,
  link,
}: ClassesProps) {
  return (
    <Section id="classes">
      {/* 2-column layout: marquee on left, title+intro+button on right.
          Phones: one column, title+intro+button on top. */}
      <div className="grid grid-cols-1 md:grid-cols-2 items-center gap-8 md:gap-12 lg:gap-16">
        {/* Right on desktop, first on phones: title, intro and "Explore all
            classes" (left-aligned at its own width), vertically centered */}
        <div className="flex flex-col gap-4 md:gap-6">
          <Heading>{content.title}</Heading>
          <p>{content.intro}</p>
          {link && (
            <div className="self-start pt-2">
              <Button href={link.href}>{link.label}</Button>
            </div>
          )}
        </div>

        {/* Left on desktop (md:order-first), under the text on phones: the
            square marquee carousel. Fills its column, up to 28rem (448px),
            32rem (512px) on large screens. @container lets each card use 100cqw
            (the frame's width) instead of w-full, which collapses in the Marquee. */}
        <div
          data-dark
          className="@container relative aspect-square w-full max-w-md lg:max-w-lg mx-auto overflow-hidden bg-brand-black text-brand-white md:order-first"
        >
          <Marquee ariaLabel={content.title} labels={pauseLabels}>
            {content.cards.map((card) => {
              const slug = classSlug(card.name);
              const inside = (
                <>
                  <Image
                    src={card.src}
                    alt={card.alt}
                    fill
                    className="object-cover"
                    sizes="(min-width: 1024px) 32rem, (min-width: 768px) 50vw, 100vw"
                  />
                  {/* Subtle dark overlay for text contrast */}
                  <div className="absolute inset-0 bg-black/25" />
                  {/* Class name: centered, bold, uppercase, larger on each square photo */}
                  <div className="absolute inset-0 flex items-center justify-center p-6">
                    <p className="text-center text-2xl sm:text-3xl lg:text-4xl font-bold uppercase tracking-wider text-brand-white">
                      <span translate="no">{card.name}</span>
                    </p>
                  </div>
                </>
              );
              // A link only when the class has a section on the Classes page.
              return sectionSlugs.includes(slug) ? (
                <Link
                  key={card.src}
                  href={`/${locale}/classes#${slug}`}
                  className={cardClasses}
                >
                  {inside}
                </Link>
              ) : (
                <div key={card.src} className={cardClasses}>
                  {inside}
                </div>
              );
            })}
          </Marquee>
        </div>
      </div>
    </Section>
  );
}
