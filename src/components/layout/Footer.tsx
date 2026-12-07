// Footer: the bottom of every page, BLOK-style (FLU-40, updated 12-04).
// Sand background, black text. Sand is kept for the Footer only.
// - Logo + motto ("Échale Mami Dale Papi"). In the dictionaries it's two lines;
//   to show it as one: hero.motto.join(" "). It stays in Spanish on both
//   versions: lang="es" translate="no", like the Hero.
// - Book: "Book a class" and "Packages" (links to Fitco, from src/lib/site.ts).
//   Fitco links (booking and payment) must open in a NEW browser tab, never on
//   this page, so visitors still have the Flux site open when they're done.
//   These are plain links, not Buttons, so add target="_blank"
//   rel="noopener noreferrer" to them yourself (Button does it automatically).
// - Follow: Instagram (studio.instagramUrl), a round icon button with an
//   aria-label from the dictionary (footer.instagram).
// - Bottom line: "© [year] Flux Fitness Studio" on the left; the policy links
//   (footer.terms, footer.privacy) in the current language on the right.
// - No address, phone, email or hours: those are in the About section's
//   "Visit us" part (FLU-68), right above. No newsletter.
// Props: dict, locale (for the policy links) and year. The layout gets the
// year from a small cached function (see FLU-40), because new Date() on its
// own stops Next.js from pre-building the pages.
// Because of FloatingButton (the "Book a class" button that floats over every section):
// - Leave empty space at the bottom (about 120px), so the button doesn't cover the
//   last line. It's up to 64px tall and sits 26px above the bottom of the screen.
// - No data-dark: the Footer is light, so the button stays black over it.
// Tests to write first: Footer.test.tsx

import Link from "next/link";
import type { Dictionary } from "@/lib/i18n";
import { fitcoPackagesUrl, fitcoScheduleUrl, studio } from "@/lib/site";
import Image from "next/image";

type FooterProps = {
  dict: Dictionary["footer"];
  motto: string[];
  locale: string;
  year: number;
};

export function Footer({ dict, motto, locale, year }: FooterProps) {
  return (
    <footer className="bg-brand-sand text-brand-black px-gutter pt-14 pb-30 md:px-gutter-lg md:pt-24">
      <div className="mx-auto max-w-content">
        {/* Top part. Phone: stacked. Desktop: logo left, columns right */}
        <div className="flex flex-col gap-10 md:flex-row md:justify-between">
          {/* Logo + motto */}
          <div>
            <Image
              src="/flux-logo-black.svg"
              alt="Flux Fitness Studio"
              width={74}
              height={28}
              className="h-[30px] w-auto md:h-10"
            />
            <p
              lang="es"
              translate="no"
              className="mt-4 text-[24px] italic md:text-[28px]"
            >
              {motto.join(" ")}
            </p>
          </div>

          {/* Book and Follow, always side by side */}
          <div className="flex gap-16">
            {/* Book column: Fitco, in a new tab */}
            <div>
              <p className="mb-2 text-label md:text-label-lg tracking-label font-bold uppercase">
                {dict.book}
              </p>
              <a
                href={fitcoScheduleUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-11 items-center hover:underline"
              >
                {dict.bookClass} <span aria-hidden="true">↗</span>
              </a>
              <a
                href={fitcoPackagesUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-11 items-center hover:underline"
              >
                {dict.packages} <span aria-hidden="true">↗</span>
              </a>
            </div>

            {/* Follow column: Instagram, an icon with a label for screen readers */}
            <div>
              <p className="mb-2 text-label md:text-label-lg tracking-label font-bold uppercase">
                {dict.follow}
              </p>
              <a
                href={studio.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={dict.instagram}
                className="flex size-12 items-center justify-center rounded-full border-[1.5px] border-brand-black hover:bg-brand-black hover:text-brand-white"
              >
                <svg
                  aria-hidden="true"
                  className="size-5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <rect x="3" y="3" width="18" height="18" rx="5" />
                  <circle cx="12" cy="12" r="4" />
                  <circle cx="17.5" cy="6.5" r="1" fill="currentColor" />
                </svg>
              </a>
            </div>
          </div>
        </div>

        {/* Bottom line: © year + policy links in the current language */}
        <div className="mt-12 flex flex-col gap-2 border-t border-brand-black/20 pt-6 md:flex-row md:items-center md:justify-between">
          <p>
            © {year} {studio.name}
          </p>
          <div className="flex gap-6">
            <Link
              href={`/${locale}/policies`}
              className="flex min-h-11 items-center hover:underline"
            >
              {dict.terms}
            </Link>
            <Link
              href={`/${locale}/privacy`}
              className="flex min-h-11 items-center hover:underline"
            >
              {dict.privacy}
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
