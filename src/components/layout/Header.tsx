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
import { useOverHero } from "./useOverHero";

type HeaderProps = {
  locale: string;
  pricesLabel: string; // "Prices" / "Precios", from the dictionary
};

export function Header({ locale, pricesLabel }: HeaderProps) {
  const pathName = usePathname();
  // The server cant measure the page, so it guesses from the URL:
  // the home page (/en or /es) has the Hero, so it starts clear
  // (useOverHero.ts, shared with the chat launcher)
  const clear = useOverHero(pathName === `/${locale}`);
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
