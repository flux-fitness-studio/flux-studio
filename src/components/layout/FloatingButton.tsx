"use client";
// FloatingButton: the main "Book a class" button. It stays at the bottom of the
// screen while the page scrolls (like the BLOK site).
// - White over dark sections and photos, black over light ones
// - Mark anything dark with data-dark so the button knows (e.g. the Hero)
// "use client" because it follows the scroll position, which only exists in the
// visitor's browser.
// Tests to write first: FloatingButton.test.tsx

import { useRef } from "react";
import { Button } from "@/components/ui/Button";
import { useOverDark } from "./useOverDark";

interface FloatingButtonProps {
  href: string;
  label: string;
}

export function FloatingButton({ href, label }: FloatingButtonProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  // Is there a dark section behind the button? (useOverDark.ts)
  const overDark = useOverDark(wrapperRef);

  return (
    // The wrapper is as wide as the screen, so pointer-events-none lets clicks
    // beside the button reach the page. The button turns them back on.
    <div
      ref={wrapperRef}
      className="pointer-events-none fixed inset-x-0 bottom-6.5 z-10 flex justify-center"
    >
      <div className="pointer-events-auto">
        <Button href={href} tone={overDark ? "light" : "dark"} size="large">
          {label}
        </Button>
      </div>
    </div>
  );
}
