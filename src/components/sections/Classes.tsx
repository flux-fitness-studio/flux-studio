// Classes: 6 class cards sliding in a continuous loop via Marquee.
//
// Shows the studio's class offerings with square photos, class names, and
// a smooth scrolling experience that respects prefers-reduced-motion.
// When visitors prefer reduced motion, the row becomes keyboard-scrollable.
//
// Props: { dict, items }
// - dict: dict.classes with title and intro text
// - items: array of { name, image, imageAlt } from dict.classes.items
//   (or later from Sanity)
//
// Each card: square photo (responsive width), class name in English with
// translate="no" (not translated on /es), dark overlay for text contrast.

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
      <Marquee ariaLabel={dict.title}>
        {items.map((item) => (
          <div
            key={item.image}
            className="relative aspect-square w-48 shrink-0 overflow-hidden rounded-2xl md:w-64"
          >
            <Image
              src={item.image}
              alt={item.imageAlt}
              fill
              className="object-cover"
              sizes="(max-width: 768px) 192px, 256px"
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
    </Section>
  );
}
