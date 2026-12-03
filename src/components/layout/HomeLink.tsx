"use client";
// HomeLink: the Header's logo link to the home page.
// Next.js <Link> keeps the scroll position when the page you're going to is
// already on screen, so clicking the logo on the home page did nothing. Here,
// if the visitor is already on the home page, it scrolls back to the top
// instead. On any other page it's a normal link home.
// "use client" because it needs to know the current page (usePathname) and to
// scroll, which only happen in the visitor's browser. The Header itself stays a
// server component.

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

type HomeLinkProps = {
  href: string;
  className?: string;
  children: ReactNode;
};

export function HomeLink({ href, className, children }: HomeLinkProps) {
  const pathname = usePathname();

  return (
    <Link
      href={href}
      className={className}
      onClick={(event) => {
        // Leave these to the browser: another page (go home as usual), a click
        // something else already handled, and clicks that open a new tab or
        // window (Cmd/Ctrl/Shift/Alt held, or not the main mouse button).
        if (
          pathname !== href ||
          event.defaultPrevented ||
          event.button !== 0 ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey
        ) {
          return;
        }
        event.preventDefault();
        // Smooth, unless the visitor asked their device for less motion.
        const reduceMotion = window.matchMedia?.(
          "(prefers-reduced-motion: reduce)",
        ).matches;
        window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
      }}
    >
      {children}
    </Link>
  );
}
