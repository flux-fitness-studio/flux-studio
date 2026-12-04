// 3. About the studio, in two parts (one section on the page):
// - About us (FLU-45): the title and intro, with square photos of the studio
//   that switch when tapped. All of it comes from Sanity (getAbout in
//   src/lib/sanity/about.ts); no small label (section intros are Title +
//   Intro only, decided 12-03). Phone: text, then the photos. Desktop: side
//   by side.
// - Visit us (FLU-68, not built yet): map, address, hours, phone and
//   Get directions, from the dictionary and src/lib/site.ts.
// Tests: About.test.tsx
import { Heading } from "@/components/ui/Heading";
import { PhotoSwitcher } from "@/components/ui/PhotoSwitcher";
import { Section } from "@/components/ui/Section";
import type { Dictionary } from "@/lib/i18n";
import type { AboutContent } from "@/lib/sanity/about";

type AboutProps = {
  dict: Dictionary["about"];
  content: AboutContent;
};

export function About({ dict, content }: AboutProps) {
  return (
    <Section id="about">
      <div className="grid gap-8 md:grid-cols-2 md:items-center md:gap-24">
        <div className="flex flex-col gap-4 md:gap-6">
          <Heading>{content.title}</Heading>
          <p className="text-body md:text-body-lg">{content.intro}</p>
        </div>
        <PhotoSwitcher photos={content.photos} nextLabel={dict.nextPhoto} />
      </div>
    </Section>
  );
}
