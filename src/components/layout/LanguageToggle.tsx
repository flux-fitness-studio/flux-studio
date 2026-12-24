// LanguageToggle: switches the site between English and Spanish.
// Shows "EN / ES" with the current language underlined (from the mock-up,
// decided 2026-11-12).
// - Keeps the visitor on the same page (FLU-106): on /en/privacy, ES goes to
//   /es/privacy; on the home page, the links are /en and /es.
// "use client" because it needs to know the current page (usePathname).
// Tests: LanguageToggle.test.tsx
// Docs: node_modules/next/dist/docs/01-app/03-api-reference/04-functions/use-pathname.md
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

// Each option is at least 44px (48px on desktop) so it's easy to tap.
// The current language (aria-current="page") is underlined, 2px thick, 6px below.
const linkClasses =
  "inline-flex min-h-11 min-w-11 items-center justify-center decoration-2 underline-offset-6 aria-[current=page]:underline md:min-h-12 md:min-w-12";

// The same page in the other language: swaps the language at the start of the
// path and keeps the rest.
//   "/en/privacy" → "/es/privacy"
//   "/", "/en/" or null (page not known yet) → "/es": the home page, with no
//   slash at the end
// A path that doesn't start with a language also gives the home page.
function pathIn(language: "en" | "es", pathname: string | null) {
  // "/en/privacy" → ["en", "privacy"]: the empty pieces around slashes go.
  const parts = (pathname ?? "").split("/").filter(Boolean);
  const rest = parts[0] === "en" || parts[0] === "es" ? parts.slice(1) : [];
  return `/${[language, ...rest].join("/")}`;
}

type LanguageToggleProps = {
  locale: string;
};

export function LanguageToggle({ locale }: LanguageToggleProps) {
  const pathname = usePathname();
  return (
    // translate="no": EN and ES are language codes, not words. Without it, a
    // translation tool turns them into "IN / IS" (Spanish "en" and "es").
    <div
      className="flex items-center text-base font-bold tracking-[0.12em]"
      translate="no"
    >
      <Link
        href={pathIn("en", pathname)}
        className={linkClasses}
        aria-current={locale === "en" ? "page" : undefined}
      >
        EN
      </Link>
      <span aria-hidden="true">/</span>
      <Link
        href={pathIn("es", pathname)}
        className={linkClasses}
        aria-current={locale === "es" ? "page" : undefined}
      >
        ES
      </Link>
    </div>
  );
}
