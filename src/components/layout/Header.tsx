"use client";
// Header: the top bar on every page.
// - Logo (links to the home page in the current language)
// - Classes: our own Classes page (/en/classes, FLU-118), same tab. On that
//   page it's marked as the current one (aria-current, underlined).
// - Coaches: our own Coaches page (/en/coaches, FLU-127), the same way
// - Schedule: Fitco's class schedule, in a new tab (FLU-107)
// - Prices: Fitco's plans page, in a new tab (FLU-74)
// - Wellness: our own Wellness page (/en/wellness, FLU-130), the last link,
//   only once it's published in Sanity (wellnessLabel; layout.tsx leaves it
//   out before that), so it never leads to "page not found"
// - Join Flux: the main button, on phones too. It opens the plans page, like
//   Prices: one is for visitors ready to start, the other for "how much?"
// - Language toggle (EN/ES)
// - Below 1024px (phones and tablets), everything but the logo and Join Flux
//   is inside the menu (MobileMenu.tsx), because the whole row doesn't fit.
//   From 1024px (lg:), the row shows instead. It was 768px (md:) until
//   FLU-127: with Coaches and Wellness, the row is too long for a 768px
//   tablet. From 1024px to 1279px the links, Join Flux and EN/ES sit a little
//   closer (24px apart, 32px from 1280px), so the Spanish row ("Bienestar")
//   still clears the logo at 1024px (FLU-130).
// - No sign-in: Fitco handles accounts.
// - Stays at the top while scrolling (fixed).
// - Clear (white logo and toggle) over the top half of the Hero, then white.
//   Pages without a Hero (no data-hero on the page) are always white.
// "use client" because it follows the scroll position, which only exists in
// the visitor's browser.

import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { fitcoPackagesUrl, fitcoScheduleUrl } from "@/lib/site";
import { HomeLink } from "./HomeLink";
import { LanguageToggle } from "./LanguageToggle";
import { MobileMenu } from "./MobileMenu";
import { usePathname } from "next/navigation";
import { useOverHero } from "./useOverHero";

// Same look as EN / ES.
const linkClasses =
  "inline-flex min-h-11 items-center text-base font-bold tracking-[0.12em] uppercase hover:underline decoration-2 underline-offset-6 md:min-h-12";

type HeaderProps = {
  locale: string;
  classesLabel: string; // "Classes" / "Clases", from the dictionary
  coachesLabel: string; // "Coaches" / "Instructores", from the dictionary
  scheduleLabel: string; // "Schedule" / "Horarios", from the dictionary
  pricesLabel: string; // "Prices" / "Precios", from the dictionary
  // "Wellness" / "Bienestar", only once the Wellness page is published.
  wellnessLabel?: string;
  joinLabel: string; // "Join Flux" / "Únete", from the dictionary
  menuLabels: { open: string; close: string }; // the phone menu's button
};

export function Header({
  locale,
  classesLabel,
  coachesLabel,
  scheduleLabel,
  pricesLabel,
  wellnessLabel,
  joinLabel,
  menuLabels,
}: HeaderProps) {
  const pathName = usePathname();
  // The server cant measure the page, so it guesses from the URL:
  // the home page (/en or /es) has the Hero, so it starts clear
  // (useOverHero.ts; the chat launcher uses its own check, useOverChatPill.ts)
  const clear = useOverHero(pathName === `/${locale}`);
  const colors = clear
    ? "border-transparent bg-transparent text-brand-white"
    : "border-brand-sand bg-brand-white text-brand-black";
  // Our own pages (Link, same tab). On the page itself, its link says so
  // (aria-current, underlined).
  function pageLink(path: string, label: string) {
    const href = `/${locale}${path}`;
    return (
      <Link
        href={href}
        aria-current={pathName === href ? "page" : undefined}
        className={`${linkClasses} aria-[current=page]:underline`}
      >
        {label}
      </Link>
    );
  }
  // In the desktop row and in the phone menu, so they're written once here.
  // Plain links: Fitco opens in a new tab (see src/lib/site.ts).
  const links = (
    <>
      {pageLink("/classes", classesLabel)}
      {pageLink("/coaches", coachesLabel)}
      <a
        href={fitcoScheduleUrl}
        target="_blank"
        rel="noopener noreferrer"
        className={linkClasses}
      >
        {scheduleLabel}
      </a>
      <a
        href={fitcoPackagesUrl}
        target="_blank"
        rel="noopener noreferrer"
        className={linkClasses}
      >
        {pricesLabel}
      </a>
      {wellnessLabel && pageLink("/wellness", wellnessLabel)}
    </>
  );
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
      <div className="flex items-center gap-4 md:gap-8 lg:gap-6 xl:gap-8">
        {/* From 1024px only: below that, these links are in the menu. */}
        <div className="hidden items-center gap-6 lg:flex xl:gap-8">
          {links}
        </div>
        {/* Over the Hero: a white outline, so it doesn't look like the white
            chat pill. On the white bar: solid black with white text, like the
            chat circle (FLU-110).
            flex-none: the button keeps its size, so its text never wraps. */}
        <div className="flex-none">
          <Button
            href={fitcoPackagesUrl}
            variant={clear ? "secondary" : "primary"}
            size="small"
            tone={clear ? "light" : "dark"}
          >
            {joinLabel}
          </Button>
        </div>
        <div className="hidden lg:block">
          <LanguageToggle locale={locale} />
        </div>
        {/* Below 1024px only. */}
        <MobileMenu labels={menuLabels}>
          {links}
          {/* EN is centred in a 44px box: -ml-2.5 lines it up with the links. */}
          <div className="-ml-2.5">
            <LanguageToggle locale={locale} />
          </div>
        </MobileMenu>
      </div>
    </header>
  );
}
