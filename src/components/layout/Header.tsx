"use client";
// Header: the top bar on every page.
// - Logo (links to the home page in the current language)
// - Prices: Fitco's plans page, in a new tab (FLU-74). Always visible, so
//   buying a package or a drop-in is one tap away from anywhere on the page.
// - Language toggle (EN/ES)
// - No sign-in: Fitco handles accounts.
// - Stays at the top while scrolling (fixed), in front of FloatingButton.
// - Clear (white logo and toggle) over the top half of the Hero, then white.
//   Pages without a Hero (no data-hero on the page) are always white.
// "use client" because it follows the scroll position, which only exists in
// the visitor's browser.

import Image from "next/image";
import { fitcoPackagesUrl } from "@/lib/site";
import { HomeLink } from "./HomeLink";
import { LanguageToggle } from "./LanguageToggle";
import { usePathname } from "next/navigation";
import { use, useSyncExternalStore } from "react";

// Is the visitor still in the top half of the Hero? No Hero on the page: white
function isOverHero(): boolean {
  const hero = document.querySelector("[data-hero]");
  if (!hero) return false;
  const { top, height } = hero.getBoundingClientRect();
  return top > -height / 2;
}

// Checks again whenever the page scrolls, the window changes size, or the
// page's content changes (like moving to the home page, where the Hero appears).
function subscribe(onChange: () => void) {
  window.addEventListener("scroll", onChange, { passive: true });
  window.addEventListener("resize", onChange);
  const observer = new MutationObserver(onChange);
  observer.observe(document.body, { childList: true, subtree: true });
  return () => {
    window.removeEventListener("scroll", onChange);
    window.removeEventListener("resize", onChange);
    observer.disconnect();
  };
}

type HeaderProps = {
  locale: string;
  pricesLabel: string; // "Prices" / "Precios", from the dictionary
};

export function Header({ locale, pricesLabel }: HeaderProps) {
  const pathName = usePathname();
  // The server cant measure the page, so it guesses from the URL:
  // the home page (/en or /es) has the Hero, so it starts clear
  const clear = useSyncExternalStore(
    subscribe,
    isOverHero,
    () => pathName === `/${locale}`,
  );
  const colors = clear
    ? "border-transparent bg-transparent text-brand-white"
    : "border-brand-sand bg-brand-white text-brand-black";
  return (
    <header
      className={`fixed inset-x-0 top-0 z-20 flex h-16 items-center justify-between border-b px-gutter transition-colors duration-200 motion-reduce:transition-none md:h-20 md:px-gutter-lg ${colors}`}
    >
      <HomeLink href={`/${locale}`} className="flex min-h-11 items-center">
        <Image
          className="h-[22px] w-auto md:h-7"
          src={clear ? "/flux-logo-white.svg" : "/flux-logo-black.svg"}
          alt="Flux Fitness Studio"
          width={74}
          height={28}
        />
      </HomeLink>
      <div className="flex items-center gap-4 md:gap-8">
        {/* Same look as EN / ES. A plain link to Fitco, so it opens in a new
            tab like every Fitco link (see src/lib/site.ts). */}
        <a
          href={fitcoPackagesUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center text-base font-bold tracking-[0.12em] uppercase hover:underline decoration-2 underline-offset-6 md:min-h-12"
        >
          {pricesLabel}
        </a>
        <LanguageToggle locale={locale} />
      </div>
    </header>
  );
}
