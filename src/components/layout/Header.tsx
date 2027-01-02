"use client";
// Header: the top bar on every page.
// - Logo (links to the home page in the current language)
// - Classes: our own Classes page (/en/classes, FLU-118), same tab. On that
//   page it's marked as the current one (aria-current, underlined).
// - Coaches: our own Coaches page (/en/coaches, FLU-127), the same way
// - Schedule: our own Schedule page (/en/schedule, FLU-142), the same way
// - Prices: our own Pricing page (/en/pricing, FLU-144), the same way.
//   Fitco only opens from those pages, for the booking or purchase itself
//   (FLU-143)
// - Wellness: our own Wellness page (/en/wellness, FLU-130), the last link,
//   only once it's published in Sanity (wellnessLabel; layout.tsx leaves it
//   out before that), so it never leads to "page not found"
// - Join Flux: the main button, on phones too. It opens the Schedule page:
//   a visitor ready to start picks a class there (01-02; it was Fitco's plans)
// - Language toggle (EN/ES). In the phone menu it comes first, with a thin
//   sand line under it (01-02)
// - Link order (01-02): Classes, Schedule, Prices, Coaches, Wellness. The
//   phone menu uses the same order.
// - From 1024px, like BLOK (01-02): the logo and the links on the left, only
//   Join Flux and EN/ES on the right.
// - Below 1024px (phones and tablets), everything but the logo and Join Flux
//   is inside the menu (MobileMenu.tsx), because the whole row doesn't fit.
//   From 1024px (lg:), the row shows instead. It was 768px (md:) until
//   FLU-127: with Coaches and Wellness, the row is too long for a 768px
//   tablet. From 1024px to 1279px everything sits closer: 32px from the logo
//   to the links and 20px between links (56px and 32px from 1280px). Measured
//   01-02 with the real fonts: at 1024px in Spanish ("Instructores",
//   "Bienestar"), the last link ends 37px before Únete; 24px between links
//   left only 21px.
// - No sign-in: Fitco handles accounts.
// - Stays at the top while scrolling (fixed).
// - Clear (white logo and toggle) over the top half of the Hero, then white.
//   Pages without a Hero (no data-hero on the page) are always white.
// "use client" because it follows the scroll position, which only exists in
// the visitor's browser.

import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { bookingLinks, bookingPaths } from "@/lib/site";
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
  const links = (
    <>
      {pageLink("/classes", classesLabel)}
      {pageLink(bookingPaths.schedule, scheduleLabel)}
      {pageLink(bookingPaths.pricing, pricesLabel)}
      {pageLink("/coaches", coachesLabel)}
      {wellnessLabel && pageLink("/wellness", wellnessLabel)}
    </>
  );
  return (
    <header
      className={`fixed inset-x-0 top-0 z-20 flex h-16 items-center justify-between border-b px-gutter transition-colors duration-200 motion-reduce:transition-none md:h-20 md:px-gutter-lg ${colors}`}
    >
      {/* Left: the logo, then (from 1024px) the links, like BLOK. */}
      <div className="flex items-center gap-8 xl:gap-14">
        <HomeLink href={`/${locale}`} className="flex min-h-11 items-center">
          <Image
            className="h-[22px] w-auto md:h-7"
            src={clear ? "/flux-logo-white.svg" : "/flux-logo-black.svg"}
            alt="Flux Fitness Studio"
            width={74}
            height={28}
          />
        </HomeLink>
        {/* From 1024px only: below that, these links are in the menu. */}
        <div className="hidden items-center gap-5 lg:flex xl:gap-8">
          {links}
        </div>
      </div>
      {/* Right: only Join Flux and EN/ES (and the menu button on phones). */}
      <div className="flex items-center gap-4 md:gap-8 lg:gap-6 xl:gap-8">
        {/* Over the Hero: a white outline, so it doesn't look like the white
            chat pill. On the white bar: solid black with white text, like the
            chat circle (FLU-110).
            flex-none: the button keeps its size, so its text never wraps. */}
        <div className="flex-none">
          <Button
            href={bookingLinks(locale).schedule}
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
          {/* EN / ES first (01-02), with a thin sand line under it, then
              the pages. EN is centred in a 44px box: -ml-2.5 lines it up
              with the links. */}
          <div className="-ml-2.5">
            <LanguageToggle locale={locale} />
          </div>
          <div
            aria-hidden="true"
            data-menu-divider=""
            className="my-1 h-px self-stretch bg-brand-sand"
          />
          {links}
        </MobileMenu>
      </div>
    </header>
  );
}
