// 4. Classes: 6 class cards sliding in the Marquee (components/ui/Marquee),
// like the BLOK site's classes section.
//
// Props, like Faq: { dict, items }
// - dict: dict.classes. Show the title (<Heading>) and the intro under it.
//   No small label above the title (decided 12-03, like BLOK), so don't show
//   dict.classes.label.
// - items: the cards, each { name, image, imageAlt }, one card per photo.
//   Show them in the order they come in.
//
// Where the content comes from
// - The classes live in Sanity (Studio → Classes), already entered with their
//   photos. Until the website reads from Sanity (FLU-65), build and test with
//   dict.classes.items as the items: same shape. Later the page passes
//   Sanity's classes in instead (and the heading from Classes → Section
//   heading), and nothing in this file changes.
// - In page.tsx: <Classes dict={dict.classes} items={dict.classes.items} />
//   after <Video />. (About goes between them later.)
//
// Each card
// - A photo with the class name on top as real text, not baked into the
//   photo, so Google can read it and it can change without editing the image
// - The class name stays in English on /es and is never translated: put
//   translate="no" on it (like the motto in Hero.tsx)
// - The photo is square, the same as the About photos: a wrapper with
//   `relative aspect-square` and next/image inside with `fill` and
//   `object-cover` (like the Hero's photo), so photos of any shape fill the
//   same square frame. Use item.image as the src as-is.
// - No description or button on the cards. A full classes page comes after
//   the landing page launches, with more about each class.
//
// The Marquee
// - Wrap the cards in <Marquee ariaLabel={dict.title}>. The label is read out
//   when a visitor has reduced motion on and the row becomes scrollable.
//
// The cards are built right here in Classes.tsx, not as a separate component:
// they're only used in this section, and the classes page will have its own
// layout.
// Tests to write first: Classes.test.tsx

import Image from "next/image";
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
      <div>
        {items.map((item) => (
          <div
            key={item.image}
            className="relative aspect-square overflow-hidden rounded-2xl"
          >
            <Image
              src={item.image}
              alt={item.imageAlt}
              fill
              className="object-cover"
            />
            <div className="absolute inset-0 bg-brand-black/45" />
            <div className="relative flex h-full items-end p-6 text-brand-white">
              <Heading level={3}>
                <span translate="no">{item.name}</span>
              </Heading>
            </div>
          </div>
        ))}
      </div>
    </Section>
  );
}
