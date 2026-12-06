// Marquee: continuous horizontal loop for repeating content (no pause on hover,
// no prev/next buttons).
// - Measures the outer container and primary group widths (updating via
//   ResizeObserver) so short rows repeat enough inert copies to cover wide
//   containers without gaps and scroll speed stays constant (default 100px/s, one pace for every row)
// - Fades the left and right edges with a CSS mask
// - Pauses movement when paused={true} (defaults to false)
// - With labels, shows a tiny pause/play button in its top-right corner
//   (PauseButton, FLU-71); not with reduced motion, where the row doesn't move
// - Accepts optional speed prop to override scroll speed (px/s); 0, negative,
//   NaN, or Infinity fall back to the default
// - Marks duplicated loop copies with aria-hidden="true" and inert so screen
//   readers and keyboard focus only visit the primary items once
// - Uses motion-safe: animation to avoid a pre-hydration motion flash and falls
//   back to a keyboard-scrollable region (with ariaLabel) when
//   prefers-reduced-motion is reduce
"use client";

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type ReactNode,
} from "react";
import { PauseButton } from "./PauseButton";

const DEFAULT_SPEED_PX_PER_SECOND = 100;
const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";
const DEFAULT_ARIA_LABEL = "Scrolling content";

// Cache one MediaQueryList per matchMedia function so getSnapshot doesn't
// allocate a new MediaQueryList on every read while still picking up test stubs.
const reducedMotionMediaQueries = new WeakMap<
  typeof window.matchMedia,
  MediaQueryList
>();

function getReducedMotionMediaQuery(): MediaQueryList | null {
  if (
    typeof window === "undefined" ||
    typeof window.matchMedia !== "function"
  ) {
    return null;
  }
  const matchMedia = window.matchMedia;
  let mediaQuery = reducedMotionMediaQueries.get(matchMedia);
  if (!mediaQuery) {
    mediaQuery = matchMedia.call(window, REDUCED_MOTION_QUERY);
    reducedMotionMediaQueries.set(matchMedia, mediaQuery);
  }
  return mediaQuery;
}

function subscribeReducedMotion(callback: () => void) {
  const mediaQuery = getReducedMotionMediaQuery();
  if (!mediaQuery) return () => {};

  const handleChange: (event: MediaQueryListEvent) => void = () => {
    callback();
  };

  if (typeof mediaQuery.addEventListener === "function") {
    mediaQuery.addEventListener("change", handleChange);
    return () => {
      if (typeof mediaQuery.removeEventListener === "function") {
        mediaQuery.removeEventListener("change", handleChange);
      }
    };
  }
  if (typeof mediaQuery.addListener === "function") {
    mediaQuery.addListener(handleChange);
    return () => {
      if (typeof mediaQuery.removeListener === "function") {
        mediaQuery.removeListener(handleChange);
      }
    };
  }
  return () => {};
}

function getReducedMotionSnapshot() {
  return getReducedMotionMediaQuery()?.matches ?? false;
}

function getReducedMotionServerSnapshot() {
  return false;
}

type MarqueeProps = {
  children: ReactNode;
  paused?: boolean;
  ariaLabel?: string;
  speed?: number;
  // The pause button's labels, from the dictionary. No labels: no button.
  labels?: { pause: string; play: string };
};

export function Marquee({
  children,
  paused = false,
  ariaLabel,
  speed = DEFAULT_SPEED_PX_PER_SECOND,
  labels,
}: MarqueeProps) {
  // Paused by the visitor with the pause button. Resets on each visit.
  const [pausedByVisitor, setPausedByVisitor] = useState(false);
  const isPaused = paused || pausedByVisitor;
  // Only a real number above 0 makes sense as px/s; anything else would stop the
  // row (0 → "Infinitys", a negative time, NaN), so use the default instead.
  const pxPerSecond =
    Number.isFinite(speed) && speed > 0 ? speed : DEFAULT_SPEED_PX_PER_SECOND;
  const containerRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const [repeatCount, setRepeatCount] = useState(1);
  const [duration, setDuration] = useState<number | null>(null);
  const prefersReducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    getReducedMotionServerSnapshot,
  );

  useEffect(() => {
    if (prefersReducedMotion) return;

    const containerEl = containerRef.current;
    const contentEl = contentRef.current;
    if (!containerEl || !contentEl) return;

    let containerWidth = containerEl.getBoundingClientRect().width;
    let contentWidth = contentEl.getBoundingClientRect().width;

    const updateMetrics = () => {
      if (contentWidth <= 0) return;
      const copies =
        containerWidth > 0
          ? Math.max(1, Math.ceil(containerWidth / contentWidth))
          : 1;
      setRepeatCount(copies);
      setDuration((copies * contentWidth) / pxPerSecond);
    };

    updateMetrics();

    if (typeof ResizeObserver === "undefined") return;

    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        if (entry.target === containerEl) {
          containerWidth = entry.contentRect.width;
        } else if (entry.target === contentEl) {
          contentWidth = entry.contentRect.width;
        }
      }
      updateMetrics();
    });
    observer.observe(containerEl);
    observer.observe(contentEl);

    return () => observer.disconnect();
  }, [prefersReducedMotion, pxPerSecond]);

  const trackStyle = duration
    ? ({ "--marquee-duration": `${duration}s` } as CSSProperties)
    : undefined;

  const row = (
    <div
      ref={containerRef}
      tabIndex={prefersReducedMotion ? 0 : undefined}
      role={prefersReducedMotion ? "region" : undefined}
      aria-label={
        prefersReducedMotion ? (ariaLabel ?? DEFAULT_ARIA_LABEL) : undefined
      }
      className={
        prefersReducedMotion
          ? "overflow-x-auto"
          : "overflow-hidden mask-x-from-90%"
      }
    >
      {/* Paused as an inline style: a class loses to the motion-safe:animate
          shorthand, which sets the play state back to running. */}
      <div
        style={
          prefersReducedMotion
            ? undefined
            : {
                ...trackStyle,
                animationPlayState: isPaused ? "paused" : undefined,
              }
        }
        className={
          prefersReducedMotion
            ? "flex w-max"
            : "flex w-max motion-safe:animate-[marquee_var(--marquee-duration,20s)_linear_infinite]"
        }
      >
        <div ref={contentRef} className="flex shrink-0">
          {children}
        </div>
        {!prefersReducedMotion &&
          Array.from({ length: repeatCount * 2 - 1 }, (_, index) => (
            <div key={index} className="flex shrink-0" aria-hidden="true" inert>
              {children}
            </div>
          ))}
      </div>
    </div>
  );

  if (!labels || prefersReducedMotion) return row;

  // The button sits outside the row, so the faded edges don't fade it.
  return (
    <div className="relative">
      {row}
      <PauseButton
        paused={pausedByVisitor}
        onToggle={() => setPausedByVisitor((wasPaused) => !wasPaused)}
        labels={labels}
        className="absolute top-0 right-0 z-10"
      />
    </div>
  );
}
