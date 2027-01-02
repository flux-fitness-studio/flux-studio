// 3. About us (FLU-45): the title and intro, with square photos of the studio
// that switch when tapped. A blank line in the intro starts a new paragraph. All of it comes from Sanity (getAbout in
// src/lib/sanity/about.ts); no small label (section intros are Title + Intro
// only, decided 12-03). Phone: text, then the photos. Desktop: side by side.
// Visit us (the map, address, phone and hours) used to be here too; since
// 01-02 it's at the end of the page, with the Call to Action (VisitUs.tsx).
// Tests: About.test.tsx
import { Heading } from "@/components/ui/Heading";
import { PhotoSwitcher } from "@/components/ui/PhotoSwitcher";
import { Section } from "@/components/ui/Section";
import type { Dictionary } from "@/lib/i18n";
import { paragraphs } from "@/lib/paragraphs";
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
          {/* A blank line in Sanity starts a new paragraph (01-02). */}
          <div className="flex flex-col gap-4 text-body md:gap-5 md:text-body-lg">
            {paragraphs(content.intro).map((paragraph, i) => (
              <p key={i}>{paragraph}</p>
            ))}
          </div>
        </div>
        <PhotoSwitcher photos={content.photos} nextLabel={dict.nextPhoto} />
      </div>
    </Section>
  );
}
