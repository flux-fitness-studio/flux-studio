// MobileMenu: the phone menu in the Header (FLU-107). A menu button (☰) that
// opens a small white card under it, on the right side of the screen.
// - Only below 1024px (phones and tablets): lg:hidden hides it from 1024px
//   wide, where the Header shows everything in a row instead (768px, md:,
//   until FLU-127 added Coaches to the row).
// - What's inside comes from the Header, as children. To add a page to the
//   menu later (Classes, Coaches, Wellness), add its link there.
// - Closes with the button (× while it's open), with Escape, or when a link in
//   it is chosen. It also closes if the window gets wide enough for the row.
// No "use client" needed here: the Header already has it, and everything it
// imports runs in the browser too.

import { useEffect, useRef, useState } from "react";

// Same width as Tailwind's lg, where the Header's row takes over.
const DESKTOP_WIDTH = 1024;

type MobileMenuProps = {
  // What the button does, for screen readers, from the dictionary.
  labels: { open: string; close: string };
  children: React.ReactNode;
};

export function MobileMenu({ labels, children }: MobileMenuProps) {
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);

  // Only listens while the menu is open.
  useEffect(() => {
    if (!open) return;
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setOpen(false);
      // Back to the button, so keyboard users don't lose their place.
      buttonRef.current?.focus();
    }
    function closeOnDesktop() {
      if (window.innerWidth >= DESKTOP_WIDTH) setOpen(false);
    }
    window.addEventListener("keydown", closeOnEscape);
    window.addEventListener("resize", closeOnDesktop);
    return () => {
      window.removeEventListener("keydown", closeOnEscape);
      window.removeEventListener("resize", closeOnDesktop);
    };
  }, [open]);

  // A click anywhere in the card comes through here; only links close it.
  function closeOnLink(event: React.MouseEvent) {
    if (!(event.target as HTMLElement).closest("a")) return;
    setOpen(false);
    // The link goes away with the card, so back to the button, like Escape.
    buttonRef.current?.focus();
  }

  return (
    <div className="lg:hidden">
      {/* 44px, so it's easy to tap. -mr-2.5 lines the icon up with the edge of
          the page, not the invisible 44px box around it. */}
      <button
        ref={buttonRef}
        type="button"
        aria-label={open ? labels.close : labels.open}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="-mr-2.5 flex size-11 cursor-pointer items-center justify-center"
      >
        {/* Three lines, or an × while it's open. currentColor: white over the
            Hero, black on white, like the rest of the nav bar. */}
        <svg
          viewBox="0 0 24 24"
          width="24"
          height="24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <path d={open ? "M6 6l12 12M18 6L6 18" : "M4 7h16M4 12h16M4 17h16"} />
        </svg>
      </button>
      {/* absolute + top-full: hangs from the bottom edge of the nav bar, over
          the page, instead of squeezing into the row. right-gutter: lines up
          with the right edge of the page. Only as wide as its links. */}
      {open && (
        <div
          onClick={closeOnLink}
          className="absolute top-full right-gutter mt-1 flex flex-col items-start rounded-2xl border-2 border-brand-black bg-brand-white px-5 py-2 text-brand-black"
        >
          {children}
        </div>
      )}
    </div>
  );
}
