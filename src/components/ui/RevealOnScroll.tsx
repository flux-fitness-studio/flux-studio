"use client";
// RevealOnScroll: a box whose parts fade up into view as it's scrolled to
// (FLU-130, the Wellness page's treatments). It only says which state it's
// in, on itself (data-reveal: shown, hidden or revealed, from
// useRevealOnScroll); the parts inside choose how to move with
// revealClasses (revealClasses.ts), so each can have its own delay (photo
// first, then text).
// - Everything is visible until JavaScript decides otherwise, and never
//   hidden with reduced motion (useRevealOnScroll.ts)
// - The parts can stay Server Components: only this box needs the browser
// Tests: useRevealOnScroll.test.tsx

import { useRef, type ReactNode } from "react";
import { useRevealOnScroll } from "./useRevealOnScroll";

type RevealOnScrollProps = {
  children: ReactNode;
  className?: string;
};

export function RevealOnScroll({ children, className }: RevealOnScrollProps) {
  const ref = useRef<HTMLDivElement>(null);
  const state = useRevealOnScroll(ref);
  return (
    <div
      ref={ref}
      data-reveal={state}
      className={`group/reveal ${className ?? ""}`}
    >
      {children}
    </div>
  );
}
