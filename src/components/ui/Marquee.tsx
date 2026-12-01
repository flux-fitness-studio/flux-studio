// Marquee: horizontally scrolling loop for repeating content.
// Renders children twice so the track loops seamlessly; the duplicated copy is
// hidden from screen readers with aria-hidden="true".
// Tests to write first: Marquee.test.tsx

import type { ReactNode } from "react";

type MarqueeProps = {
  children: ReactNode;
};

export function Marquee({ children }: MarqueeProps) {
  return (
    <div className="overflow-hidden">
      <div className="flex w-max animate-[marquee_var(--marquee-duration,20s)_linear_infinite]">
        <div className="flex shrink-0">{children}</div>
        <div className="flex shrink-0" aria-hidden="true">
          {children}
        </div>
      </div>
    </div>
  );
}
