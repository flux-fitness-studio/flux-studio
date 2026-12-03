// Header: the top bar on every page.
// - Logo (links to the home page in the current language)
// - Language toggle (EN/ES)
// - No sign-in: Fitco handles accounts.
// - Stays at the top while scrolling (fixed), in front of FloatingButton.
// Later (FLU-61): clear over the Hero with a white logo and toggle, then
// white once the visitor scrolls past half the Hero. Pages without a Hero: white.

import Image from "next/image";
import { HomeLink } from "./HomeLink";
import { LanguageToggle } from "./LanguageToggle";

type HeaderProps = {
  locale: string;
};

export function Header({ locale }: HeaderProps) {
  return (
    <header className="fixed inset-x-0 top-0 z-20 flex h-16 items-center justify-between border-b border-brand-sand bg-brand-white px-gutter text-brand-black md:h-20 md:px-gutter-lg">
      <HomeLink href={`/${locale}`} className="flex min-h-11 items-center">
        <Image
          className="h-[22px] w-auto md:h-7"
          src="/flux-logo-black.svg"
          alt="Flux Fitness Studio"
          width={74}
          height={28}
        />
      </HomeLink>
      <div className="flex items-center">
        <LanguageToggle locale={locale} />
      </div>
    </header>
  );
}
