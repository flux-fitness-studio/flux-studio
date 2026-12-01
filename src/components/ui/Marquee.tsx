// Marquee: horizontally scrolling loop for repeating content.
// Measures one copy's width so the scroll speed stays at 70px/s regardless of
// card count or size, fades the left and right edges, pauses when paused={true},
// and hides the duplicated loop copy from screen readers with aria-hidden="true".
// Tests to write first: Marquee.test.tsx
"use client";

import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";

const SPEED_PX_PER_SECOND = 70;

type MarqueeProps = {
  children: ReactNode;
  paused?: boolean;
};

export function Marquee({ children, paused = false }: MarqueeProps) {
  const contentRef = useRef<HTMLDivElement>(null);
  const [duration, setDuration] = useState<number | null>(null);

  useEffect(() => {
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
  }, []);

  const trackStyle = duration
    ? ({ "--marquee-duration": `${duration}s` } as CSSProperties)
    : undefined;

  return (
    <div className="overflow-hidden mask-x-from-90%">
      <div
        style={trackStyle}
        className={`flex w-max animate-[marquee_var(--marquee-duration,20s)_linear_infinite] ${
          paused ? "[animation-play-state:paused]" : ""
        }`}
      >
        <div ref={contentRef} className="flex shrink-0">
          {children}
        </div>
        <div className="flex shrink-0" aria-hidden="true">
          {children}
        </div>
      </div>
    </div>
  );
}
