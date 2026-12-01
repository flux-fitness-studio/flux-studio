// Marquee: continuous horizontal loop for repeating content (no pause on hover,
// no prev/next buttons).
// - Measures one copy's width so the scroll speed stays at 70px/s
// - Fades the left and right edges with a CSS mask
// - Pauses movement when paused={true} (defaults to false)
// - Hides the duplicated loop copy from screen readers with aria-hidden="true"
// - Falls back to a keyboard-scrollable region (with ariaLabel) when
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

const SPEED_PX_PER_SECOND = 70;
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
};

export function Marquee({ children, paused = false, ariaLabel }: MarqueeProps) {
  const contentRef = useRef<HTMLDivElement>(null);
  const [duration, setDuration] = useState<number | null>(null);
  const prefersReducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    getReducedMotionServerSnapshot,
  );

  useEffect(() => {
    if (prefersReducedMotion) return;

    const el = contentRef.current;
    if (!el) return;

    const updateDuration = (width: number) => {
      if (width > 0) {
        setDuration(width / SPEED_PX_PER_SECOND);
      }
    };

    updateDuration(el.getBoundingClientRect().width);

    if (typeof ResizeObserver === "undefined") return;

    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry) {
        updateDuration(entry.contentRect.width);
      }
    });
    observer.observe(el);

    return () => observer.disconnect();
  }, [prefersReducedMotion]);

  const trackStyle = duration
    ? ({ "--marquee-duration": `${duration}s` } as CSSProperties)
    : undefined;

  return (
    <div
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
      <div
        style={prefersReducedMotion ? undefined : trackStyle}
        className={
          prefersReducedMotion
            ? "flex w-max"
            : `flex w-max animate-[marquee_var(--marquee-duration,20s)_linear_infinite] ${
                paused ? "[animation-play-state:paused]" : ""
              }`
        }
      >
        <div ref={contentRef} className="flex shrink-0">
          {children}
        </div>
        {!prefersReducedMotion && (
          <div className="flex shrink-0" aria-hidden="true">
            {children}
          </div>
        )}
      </div>
    </div>
  );
}
