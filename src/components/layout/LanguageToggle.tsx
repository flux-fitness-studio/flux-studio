// LanguageToggle: switches the site between /en and /es.
// Shows "EN / ES" with the current language underlined (from the mock-up,
// decided 2026-11-12). EN links to /en, ES links to /es.
// Later: keep the visitor on the same page when they switch.
// Tests to write first: LanguageToggle.test.tsx

import Link from "next/link";

type LanguageToggleProps = {
  locale: string;
};

export function LanguageToggle({ locale }: LanguageToggleProps) {
  return (
    <div>
      <Link href="/en" aria-current={locale === "en" ? "page" : undefined}>
        EN
      </Link>
      <span>/</span>
      <Link href="/es" aria-current={locale === "es" ? "page" : undefined}>
        ES
      </Link>
    </div>
  );
}
