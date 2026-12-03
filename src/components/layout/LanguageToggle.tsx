// LanguageToggle: switches the site between /en and /es.
// Shows "EN / ES" with the current language underlined (from the mock-up,
// decided 2026-11-12). EN links to /en, ES links to /es.
// Later: keep the visitor on the same page when they switch.

import Link from "next/link";

// Each option is at least 44px (48px on desktop) so it's easy to tap.
// The current language (aria-current="page") is underlined, 2px thick, 6px below.
const linkClasses =
  "inline-flex min-h-11 min-w-11 items-center justify-center decoration-2 underline-offset-6 aria-[current=page]:underline md:min-h-12 md:min-w-12";

type LanguageToggleProps = {
  locale: string;
};

export function LanguageToggle({ locale }: LanguageToggleProps) {
  return (
    // translate="no": EN and ES are language codes, not words. Without it, a
    // translation tool turns them into "IN / IS" (Spanish "en" and "es").
    <div
      className="flex items-center text-base font-bold tracking-[0.12em]"
      translate="no"
    >
      <Link
        href="/en"
        className={linkClasses}
        aria-current={locale === "en" ? "page" : undefined}
      >
        EN
      </Link>
      <span aria-hidden="true">/</span>
      <Link
        href="/es"
        className={linkClasses}
        aria-current={locale === "es" ? "page" : undefined}
      >
        ES
      </Link>
    </div>
  );
}
