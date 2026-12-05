// Classes: 2-column BLOK London-inspired layout with 6 square class cards sliding
// in a marquee carousel.
//
// Left column (or stacked first on mobile): Full-frame square marquee carousel with
// each of 6 class cards filling the frame (w-full shrink-0). Sharp square corners
// (no rounded), class names centered and bold uppercase on top of photos.
// Right column (or stacked second on mobile): Title and intro text, vertically
// centered next to the carousel. No label, no description, no button per FLU-46.
// Respects prefers-reduced-motion by becoming a keyboard-scrollable region.
//
// Props: { dict, items }
// - dict: dict.classes with title and intro text
// - items: array of { name, image, imageAlt } from dict.classes.items
//   (or later from Sanity)

import Image from "next/image";
import { Marquee } from "@/components/ui/Marquee";
import { Heading } from "@/components/ui/Heading";
import { Section } from "@/components/ui/Section";
import type { Dictionary } from "@/lib/i18n";

type ClassItem = {
  name: string;
  image: string;
  imageAlt: string;
};

type ClassesProps = {
  dict: Dictionary["classes"];
  items: ClassItem[];
};

export function Classes({ dict, items }: ClassesProps) {
  return (
    <Section id="classes">
      {/* 2-column layout: marquee on left, title+intro on right (stacked on mobile) */}
      <div className="grid grid-cols-1 md:grid-cols-2 items-center gap-8 md:gap-12 lg:gap-16">
        {/* Left: Square marquee carousel, capped to viewport with max-w-lg */}
        <div
          data-dark
          className="relative aspect-square w-full max-w-lg mx-auto overflow-hidden rounded-none bg-brand-black"
        >
          <Marquee ariaLabel={dict.title}>
            {items.map((item) => (
              <div
                key={item.image}
                className="relative aspect-square w-full shrink-0"
              >
                <Image
                  src={item.image}
                  alt={item.imageAlt}
                  fill
                  className="object-cover"
                  sizes="(max-width: 768px) 100vw, 512px"
                />
                <div className="absolute inset-0 bg-brand-black/45" />
                {/* Class name: centered, bold, uppercase, on top of photo */}
                <div className="absolute inset-0 flex items-center justify-center p-6">
                  <p className="text-center font-bold uppercase text-brand-white">
                    <span translate="no">{item.name}</span>
                  </p>
                </div>
              </div>
            ))}
          </Marquee>
        </div>

        {/* Right: Title and intro, vertically centered */}
        <div className="flex flex-col gap-4 md:gap-6">
          <Heading>{dict.title}</Heading>
          <p>{dict.intro}</p>
        </div>
      </div>
    </Section>
  );
}
