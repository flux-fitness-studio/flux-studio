"use client";
// FloatingButton: the main "Book a class" button. It stays at the bottom of the
// screen while the page scrolls (like the BLOK site).
// - White over dark sections and photos, black over light ones
// - Mark anything dark with data-dark so the button knows (e.g. the Hero)
// "use client" because it follows the scroll position, which only exists in the
// visitor's browser.
// Tests to write first: FloatingButton.test.tsx

import { useCallback, useRef, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/Button";

// Is there a dark section behind the middle of the button? Measures the real button,
// because it's shorter on phones (48px) than on desktop (64px). Checks left and
// right too: on desktop the dark Classes photo fills only the left column.
function isOverDark(wrapper: HTMLElement | null): boolean {
  const button = wrapper?.querySelector("a");
  if (!button) return true; // not on the page yet: it starts on the dark Hero
  const {
    top: buttonTop,
    height,
    left: buttonLeft,
    width,
  } = button.getBoundingClientRect();
  const x = buttonLeft + width / 2;
  const y = buttonTop + height / 2;
  return [...document.querySelectorAll("[data-dark]")].some((element) => {
    const { top, bottom, left, right } = element.getBoundingClientRect();
    return top <= y && bottom >= y && left <= x && right >= x;
  });
}

// Checks again whenever the page scrolls or the window changes size.
function subscribe(onChange: () => void) {
  window.addEventListener("scroll", onChange, { passive: true });
  window.addEventListener("resize", onChange);
  return () => {
    window.removeEventListener("scroll", onChange);
    window.removeEventListener("resize", onChange);
  };
}

interface FloatingButtonProps {
  href: string;
  label: string;
}

export function FloatingButton({ href, label }: FloatingButtonProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const getOverDark = useCallback(() => isOverDark(wrapperRef.current), []);

  // useSyncExternalStore: React's hook for following something outside React (here,
  // scrolling). The last argument is the answer on the server, where there's no
  // screen: the page starts on the dark Hero, so true.
  const overDark = useSyncExternalStore(subscribe, getOverDark, () => true);

  return (
    // The wrapper is as wide as the screen, so pointer-events-none lets clicks
    // beside the button reach the page. The button turns them back on.
    <div
      ref={wrapperRef}
      className="pointer-events-none fixed inset-x-0 bottom-[26px] z-10 flex justify-center"
    >
      <div className="pointer-events-auto">
        <Button href={href} tone={overDark ? "light" : "dark"} size="large">
          {label}
        </Button>
      </div>
    </div>
  );
}
