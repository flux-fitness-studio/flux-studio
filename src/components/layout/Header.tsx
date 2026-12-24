"use client";
// Header: the top bar on every page.
// - Logo (links to the home page in the current language)
// - Classes: our own Classes page (/en/classes, FLU-118), same tab. On that
//   page it's marked as the current one (aria-current, underlined).
// - Schedule: Fitco's class schedule, in a new tab (FLU-107)
// - Prices: Fitco's plans page, in a new tab (FLU-74)
// - Join Flux: the main button, on phones too. It opens the plans page, like
//   Prices: one is for visitors ready to start, the other for "how much?"
// - Language toggle (EN/ES)
// - On phones, everything but the logo and Join Flux is inside the menu
//   (MobileMenu.tsx), because the whole row doesn't fit.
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
  scheduleLabel: string; // "Schedule" / "Horarios", from the dictionary
  pricesLabel: string; // "Prices" / "Precios", from the dictionary
  joinLabel: string; // "Join Flux" / "Únete", from the dictionary
  menuLabels: { open: string; close: string }; // the phone menu's button
};

export function Header({
  locale,
  classesLabel,
  scheduleLabel,
  pricesLabel,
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
  // On the Classes page itself? Then its link says so.
  const classesHref = `/${locale}/classes`;
  const onClassesPage = pathName === classesHref;
  // In the desktop row and in the phone menu, so they're written once here.
  // Classes is on this site (Link, same tab). Plain links: Fitco opens in a
  // new tab (see src/lib/site.ts).
  const links = (
    <>
      <Link
        href={classesHref}
        aria-current={onClassesPage ? "page" : undefined}
        className={`${linkClasses} aria-[current=page]:underline`}
      >
        {classesLabel}
      </Link>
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
      <div className="flex items-center gap-4 md:gap-8">
        {/* Desktop only: phones have these links in the menu. */}
        <div className="hidden items-center gap-8 md:flex">{links}</div>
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
        <div className="hidden md:block">
          <LanguageToggle locale={locale} />
        </div>
        {/* Phones only. */}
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
