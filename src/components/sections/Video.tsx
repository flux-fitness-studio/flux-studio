"use client";
// 2. Video: a wide, full-width video of the classes, right after the Hero.
// - Waits to download until the rest of the page has loaded, so it doesn't slow
//   down the Hero photo
// - A still photo (the poster) covers it until it's really playing, then fades out
// - Plays by itself, with no sound, over and over
// - No title under it (the "We Are Flux" title was removed 12-03; About
//   follows right after it). Only a tiny pause button in its top-right corner
//   (PauseButton, FLU-71)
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
          h-[340px] (phones, almost square) and h-[670px] (desktop), like the BLOK site.
          Set heights save the space before the video loads, so the page doesn't jump.
          data-dark: tells the chat button to be white over it.
          data-chat-pill: and to stay a pill, like over the Hero. It shrinks
          where the video ends and "We Are Flux" starts (FLU-108). */}
      <div
        data-dark
        data-chat-pill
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
        {labels && (
          <PauseButton
            paused={paused}
            onToggle={togglePaused}
            labels={labels}
            className="absolute top-0 right-0 z-10 text-brand-white"
          />
        )}
      </div>
    </>
  );
}
