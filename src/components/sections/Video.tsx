"use client";
// 2. Video: a wide, full-width video of the classes, right after the Hero.
// - Waits to download until the rest of the page has loaded, so it doesn't slow
//   down the Hero photo
// - A still photo (the poster) covers it until it's really playing, then fades out
// - Plays by itself, with no sound, over and over
// - Nothing on top of it; the section title is below, on white (like the BLOK site)
// The video is in public/videos for now and moves to Sanity later, so its
// address and the poster's come in as props.
// "use client" because waiting and playing only work in the visitor's browser.
// Tests to write first: Video.test.tsx

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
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
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    // The browser may refuse to play (e.g. low power mode). The still photo stays.
    const play = () => {
      video.play().catch(() => {});
    };

    // Start downloading and playing once everything else has loaded.
    if (document.readyState === "complete") play();
    else window.addEventListener("load", play);

    // Some phones won't start a video that's off screen, so try again when it
    // comes into view.
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) play();
    });
    observer.observe(video);

    return () => {
      window.removeEventListener("load", play);
      observer.disconnect();
    };
  }, []);

  return (
    <>
      {/* The video is outside Section, whose side padding and max width would stop
          it from filling the whole width.
          h-[340px] (phones, almost square) and h-[670px] (desktop), like the BLOK site.
          Set heights save the space before the video loads, so the page doesn't jump.
          data-dark: tells FloatingButton to be white over it. */}
      <div
        data-dark
        className="relative h-[340px] w-full overflow-hidden bg-brand-black md:h-[670px]"
      >
        {/* preload="none" and no autoPlay: nothing downloads until play() above.
            muted + playsInline: without them, phones won't play it by itself.
            onTimeUpdate: past 0 seconds means a frame is really showing.
            aria-hidden: it's decoration, with no information to read out. */}
        <video
          ref={videoRef}
          src={src}
          preload="none"
          muted
          loop
          playsInline
          aria-hidden="true"
          onTimeUpdate={(event) => {
            if (event.currentTarget.currentTime > 0) setIsPlaying(true);
          }}
          className="absolute inset-0 h-full w-full object-cover"
        />
        {/* Our own photo instead of the video's poster setting: browsers drop that one
            as soon as the video starts, before there's a frame to show (a black flash).
            alt="": decoration, like the video.
            sizes: the video is 16:9, so at 340px tall it's 605px wide (670px: 1192px), with the sides cut off. */}
        <Image
          src={poster}
          alt=""
          fill
          sizes="(min-width: 768px) max(100vw, 1192px), max(100vw, 605px)"
          className={`object-cover transition-opacity duration-500 ${isPlaying ? "opacity-0" : "opacity-100"}`}
        />
      </div>
      <Section>
        <div className="text-center">
          <Heading>{dict.title}</Heading>
        </div>
      </Section>
    </>
  );
}
