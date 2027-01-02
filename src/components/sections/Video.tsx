"use client";
// Video: the class video that fills the first screen of the homepage,
// inside the Hero (FLU-141: it replaced the Hero photo), like BLOK.
// - Waits to download until the rest of the page has loaded, so the page
//   itself shows first
// - A still photo (the poster) covers it until it's really playing, then fades
//   out. It's the first thing visitors see, so it loads before anything else.
// - No text on it, and no dark layer over it: only a light fade at the top, so
//   the Header's white logo and links stay readable over a bright frame
// - Plays by itself, with no sound, over and over
// - Only a tiny pause button in its top-right corner, just below the Header
//   (PauseButton, FLU-71)
// - data-hero: the Header stays clear over its top half (useOverHero.ts).
//   The chat button's pill marker (data-chat-pill) is on the Hero around it.
// - Doesn't play by itself when the visitor asked for reduced motion, and
//   stays paused once they pause it, even when it scrolls back into view
// The video is in public/videos for now and moves to Sanity later, so its
// address and the poster's come in as props.
// "use client" because waiting and playing only work in the visitor's browser.
// Tests to write first: Video.test.tsx

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import { PauseButton } from "@/components/ui/PauseButton";

interface VideoProps {
  src: string;
  poster: string;
  // The pause button's labels, from the dictionary. No labels: no button.
  labels?: { pause: string; play: string };
}

// Has the visitor asked their device for less motion? Read like Marquee does,
// so it updates if they change the setting while the page is open.
const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";
function reducedMotionQuery() {
  return typeof window.matchMedia === "function"
    ? window.matchMedia(REDUCED_MOTION_QUERY)
    : null;
}
function subscribeReducedMotion(onChange: () => void) {
  const query = reducedMotionQuery();
  if (typeof query?.addEventListener !== "function") return () => {};
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}
const getReducedMotion = () => Boolean(reducedMotionQuery()?.matches);
// The server can't know, so it guesses "no" (the still photo shows anyway).
const getReducedMotionOnServer = () => false;

export function Video({ src, poster, labels }: VideoProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const reducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotion,
    getReducedMotionOnServer,
  );
  // The visitor's own choice with the pause button (null: not chosen yet).
  // Until they choose, reduced motion means paused. Resets on each visit.
  const [choice, setChoice] = useState<"paused" | "playing" | null>(null);
  const paused = choice ? choice === "paused" : reducedMotion;
  // A ref too, so the play checks below read the latest value without
  // restarting the effect.
  const pausedRef = useRef(paused);
  useEffect(() => {
    pausedRef.current = paused;
    // Paused while it's playing, e.g. reduced motion turned on mid-visit:
    // stop it. (The button stops it itself, so it's already paused then.)
    const video = videoRef.current;
    if (paused && video && !video.paused) video.pause();
  }, [paused]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    // The browser may refuse to play (e.g. low power mode). The still photo
    // stays. Never restarts a video the visitor paused.
    const play = () => {
      if (pausedRef.current) return;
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

  const togglePaused = () => {
    const video = videoRef.current;
    if (!video) return;
    const pause = !paused;
    pausedRef.current = pause;
    setChoice(pause ? "paused" : "playing");
    if (pause) video.pause();
    else video.play().catch(() => {});
  };

  return (
    <>
      {/* The video is outside Section, whose side padding and max width would stop
          it from filling the whole width.
          h-svh: the whole first screen, on phones and desktop (FLU-141). svh
          is the screen's height with the phone browser's bars showing, so it
          doesn't change when they hide and the page doesn't jump.
          A set height saves the space before the video loads, so the page doesn't jump.
          data-dark: tells the chat button to be white over it.
          data-hero: tells the Header to stay clear over its top half. */}
      <div
        data-dark
        data-hero
        className="relative h-svh w-full overflow-hidden bg-brand-black"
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
            loading + fetchPriority: it's the first thing on the page, so the
            browser loads it before anything else (Next.js 16 prefers these to
            the old priority prop).
            sizes: the video is 16:9 and fills the screen, so on a tall phone
            screen it's about 1.78 × the screen's height wide, with the sides
            cut off. */}
        <Image
          src={poster}
          alt=""
          fill
          loading="eager"
          fetchPriority="high"
          sizes="max(100vw, 178vh)"
          className={`object-cover transition-opacity duration-500 ${isPlaying ? "opacity-0" : "opacity-100"}`}
        />
        {/* A light fade at the top only, under the Header (64px phones, 80px
            desktop), so its white logo and links stay readable. */}
        <div
          data-testid="top-fade"
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-linear-to-b from-brand-black/45 to-transparent md:h-40"
        />
        {/* top-16 / md:top-20: just below the fixed Header. */}
        {labels && (
          <PauseButton
            paused={paused}
            onToggle={togglePaused}
            labels={labels}
            className="absolute top-16 right-0 z-10 text-brand-white md:top-20"
          />
        )}
      </div>
    </>
  );
}
