"use client";
// useRevealOnScroll: whether a part of the page should fade up into view as
// it's scrolled to (the Wellness page's treatments, FLU-130, Kanami's
// "Wellness with motion" board, approved 12-30).
// - "shown": visible, nothing to animate. Always the first state, so the
//   page the server sends (and the page without JavaScript) shows everything.
//   It stays "shown" when the part is already on screen when the page opens
//   (no flash of hiding something the visitor is looking at), with reduced
//   motion, or without IntersectionObserver (very old browsers).
// - "hidden": below the screen, waiting to be scrolled to
// - "revealed": scrolled into view: it fades up, once, and stays (the
//   observer stops watching)
// The CSS for each state is in RevealOnScroll.tsx and the parts inside it.
// Tests: useRevealOnScroll.test.tsx
// Docs: https://developer.mozilla.org/docs/Web/API/Intersection_Observer_API

import { useEffect, useState, type RefObject } from "react";

export type RevealState = "shown" | "hidden" | "revealed";

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

// Reduced motion on, or no way to ask (very old browsers): no animation.
function prefersReducedMotion() {
  return (
    typeof window.matchMedia !== "function" ||
    window.matchMedia(REDUCED_MOTION).matches
  );
}

export function useRevealOnScroll(
  ref: RefObject<HTMLElement | null>,
): RevealState {
  const [state, setState] = useState<RevealState>("shown");

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    if (typeof IntersectionObserver !== "function") return;
    if (prefersReducedMotion()) return;
    // Already on screen when the page opens: leave it as it is.
    if (element.getBoundingClientRect().top < window.innerHeight) return;

    // Below the screen: hide it until it's scrolled to. Set from the
    // effect on purpose: the server can't know where the screen ends.
    setState("hidden");
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setState("revealed");
          observer.disconnect();
        }
      },
      // Once it is a little way onto the screen, so the fade is seen.
      { rootMargin: "0px 0px -10% 0px" },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);

  return state;
}
