"use client";
// 2. Video: a wide, full-width video of the classes, right after the Hero.
// - Waits to download until people scroll to it, so it doesn't slow down the Hero.
//   A still photo (the poster) shows until then.
// - Then plays by itself, with no sound, over and over
// - Nothing on top of it; the section title is below, on white (like the BLOK site)
// The video is in public/videos for now and moves to Sanity later, so its
// address and the poster's come in as props.
// "use client" because noticing the scroll only works in the visitor's browser.
// Tests to write first: Video.test.tsx

import { useEffect, useRef } from "react";
import { Heading } from "@/components/ui/Heading";
import { Section } from "@/components/ui/Section";
import type { Dictionary } from "@/lib/i18n";

interface VideoProps {
  dict: Dictionary["video"];
  src: string;
  poster: string;
}

export function Video({ dict, src, poster }: VideoProps) {
  const videoRef = useRef<HTMLVideoElement>(null);

  // Starts the video the first time it comes into view.
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect(); // once is enough
        // The browser may refuse to play (e.g. low power mode). The poster stays.
        video.play().catch(() => {});
      },
      // -1px: the video touches the bottom of the Hero. Without this, touching the
      // edge of the screen would count as "in view" as soon as the page opens.
      { rootMargin: "0px 0px -1px 0px" },
    );
    observer.observe(video);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      {/* The video is outside Section, whose side padding and max width would stop
          it from filling the whole width.
          aspect-video (phones) and h-[670px] (desktop, like the BLOK site) save the
          space before the video loads, so the page doesn't jump.
          preload="none" and no autoPlay: nothing downloads until play() above.
          muted + playsInline: without them, phones won't play it by itself.
          data-dark: tells FloatingButton to be white over it.
          aria-hidden: it's decoration, with no information to read out. */}
      <video
        ref={videoRef}
        data-dark
        src={src}
        poster={poster}
        preload="none"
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
