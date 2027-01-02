// Footer: the bottom of every page, BLOK-style (FLU-40, updated 12-04).
// Sand background, black text. Sand section backgrounds are kept for the
// Footer, with one exception on purpose: the Feral Flow strip on the
// Wellness page (FeralFlowStrip.tsx, FLU-130), where her brand shows, is the
// only sand section background outside the Footer. (Sand also appears in
// smaller places: divider lines, tags, Button's hover.)
// - Logo + a short description of the studio (FLU-72), in the page's
//   language, like BLOK's. It replaced the motto, which is on the Hero's
//   video (FLU-141). The owner edits it in Sanity (Studio → Footer, FLU-79); the
//   layout gets it with getFooter. None published yet: just the logo.
// - Book: "Book a class" and "Packages" (links to Fitco, from src/lib/site.ts).
//   Fitco links (booking and payment) must open in a NEW browser tab, never on
//   this page, so visitors still have the Flux site open when they're done.
//   These are plain links, not Buttons, so add target="_blank"
//   rel="noopener noreferrer" to them yourself (Button does it automatically).
// - Follow: Instagram (studio.instagramUrl), a round icon button with an
//   aria-label from the dictionary (footer.instagram).
// - Bottom line: "© [year] Flux Fitness Studio", then links to the Policies
//   page (footer.terms) and the Privacy page (footer.privacy), in the page's
//   language (FLU-73). Their text is written in Sanity (FLU-105): publish both
//   entries, or the links lead to "page not found".
// - No address, phone, email or hours: those are in the About section's
//   "Visit us" part (FLU-68), right above. No newsletter.
// Props: dict, locale ("en" or "es", for the two links), year and
// description. The layout gets the
// year from a small cached function (see FLU-40), because new Date() on its
// own stops Next.js from pre-building the pages.
// Because of the chat button (ChatLauncher), which floats over every section:
// - Leave empty space at the bottom (about 120px), so the button doesn't cover the
//   last line.
// - No data-dark: the Footer is light, so the button stays black over it.
// Tests to write first: Footer.test.tsx

import type { Dictionary } from "@/lib/i18n";
import { fitcoPackagesUrl, fitcoScheduleUrl, studio } from "@/lib/site";
import Image from "next/image";
import Link from "next/link";

// The ↗ after the Fitco links, drawn as a thin line in the text's color. Not
// the ↗ character: phones (iPhones especially) show that as a big grey emoji
// (FLU-79). Decoration only, so screen readers skip it.
function ArrowIcon() {
  return (
    <svg
      aria-hidden="true"
      className="size-4"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M7 17 17 7M8 7h9v9" />
    </svg>
  );
}

type FooterProps = {
  dict: Dictionary["footer"];
  locale: string; // "en" or "es": the links go to /en/privacy, /es/policies…
  year: number;
  // From Sanity, in the page's language. null: not published yet.
  description: string | null;
};

export function Footer({ dict, locale, year, description }: FooterProps) {
  return (
    <footer className="bg-brand-sand text-brand-black px-gutter pt-14 pb-30 md:px-gutter-lg md:pt-24">
      <div className="mx-auto max-w-content">
        {/* Top part. Phone: stacked. Desktop: logo left, columns right */}
        <div className="flex flex-col gap-10 md:flex-row md:justify-between">
          {/* Logo + description. Smaller and softer than body text, like
              BLOK's (black at 70% still passes contrast on sand). max-w-sm
              (384px, about a third of the 1200px content) keeps it in the
              left third, like BLOK's, clear of the chat button. */}
          <div>
            <Image
              src="/flux-logo-black.svg"
              alt="Flux Fitness Studio"
              width={74}
              height={28}
              className="h-[30px] w-auto md:h-10"
            />
            {description && (
              <p className="mt-4 max-w-sm text-lg text-brand-black/70">
                {description}
              </p>
            )}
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
                className="flex min-h-11 items-center gap-1 hover:underline"
              >
                {dict.bookClass} <ArrowIcon />
              </a>
              <a
                href={fitcoPackagesUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-11 items-center gap-1 hover:underline"
              >
                {dict.packages} <ArrowIcon />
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

        {/* Bottom line: © year, then the Policies and Privacy links (same
            tab: they're inside the site). Small, uppercase and spaced out,
            like the column headings. Wraps onto two lines on narrow phones. */}
        <div className="mt-12 flex flex-wrap items-center gap-x-8 gap-y-2 border-t border-brand-black/20 pt-6 text-label md:text-label-lg tracking-label uppercase text-brand-black/70">
          <p>
            © {year} {studio.name}
          </p>
          <Link
            href={`/${locale}/policies`}
            className="inline-flex min-h-11 items-center hover:underline"
          >
            {dict.terms}
          </Link>
          <Link
            href={`/${locale}/privacy`}
            className="inline-flex min-h-11 items-center hover:underline"
          >
            {dict.privacy}
          </Link>
        </div>
      </div>
    </footer>
  );
}
