// Classes: 6 full-frame square class cards sliding in a continuous loop via Marquee.
//
// Shows the studio's class offerings with large square photos (one at a time, filling
// the marquee frame) and class names overlaid. The marquee has sharp square corners
// (not rounded) and respects prefers-reduced-motion by becoming a keyboard-scrollable
// region with aria-label for screen readers.
//
// Props: { dict, items }
// - dict: dict.classes with title and intro text
// - items: array of { name, image, imageAlt } from dict.classes.items
//   (or later from Sanity)
//
// Layout: title + intro stacked above the marquee (full-width), then a full-frame
// square photo carousel where each card slides smoothly to the next. No rounded corners,
// no button, no description per FLU-46.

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
      <div className="flex flex-col gap-4 md:gap-6">
        <Heading>{dict.title}</Heading>
        <p>{dict.intro}</p>
      </div>
      {/* Full-frame square carousel: each card is w-full shrink-0, so only one
          fits in the marquee at a time. Set height for perfect square on all widths.
          data-dark: tells FloatingButton to be white over the marquee. */}
      <div
        data-dark
        className="relative mt-section md:mt-section-lg aspect-square w-full overflow-hidden bg-brand-black"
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
                sizes="(max-width: 768px) 100vw, 100vw"
              />
              <div className="absolute inset-0 bg-brand-black/45" />
              <div className="relative flex h-full items-end p-6 text-brand-white">
                <Heading level={3}>
                  <span translate="no">{item.name}</span>
                </Heading>
              </div>
            </div>
          ))}
        </Marquee>
      </div>
    </Section>
  );
}
