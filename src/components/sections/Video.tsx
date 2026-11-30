// 2. Video: a wide, full-width video of the classes, right after the Hero.
// - Plays by itself, with no sound, over and over
// - Nothing on top of it; the section title is below, on white (like the BLOK site)
// The video is in public/videos for now and moves to Sanity later, so its
// address comes in as a prop.
// Tests to write first: Video.test.tsx

import { Heading } from "@/components/ui/Heading";
import { Section } from "@/components/ui/Section";
import type { Dictionary } from "@/lib/i18n";

interface VideoProps {
  dict: Dictionary["video"];
  src: string;
}

export function Video({ dict, src }: VideoProps) {
  return (
    <>
      {/* The video is outside Section, whose side padding and max width would stop
          it from filling the whole width.
          aspect-video (phones) and h-[670px] (desktop, like the BLOK site) save the
          space before the video loads, so the page doesn't jump.
          muted + playsInline: without them, phones won't autoplay it.
          data-dark: tells FloatingButton to be white over it.
          aria-hidden: it's decoration, with no information to read out. */}
      <video
        data-dark
        src={src}
        autoPlay
        muted
        loop
        playsInline
        aria-hidden="true"
        className="block aspect-video w-full bg-brand-black object-cover md:aspect-auto md:h-[670px]"
      />
      <Section>
        <div className="text-center">
          <Heading>{dict.title}</Heading>
        </div>
      </Section>
    </>
  );
}
