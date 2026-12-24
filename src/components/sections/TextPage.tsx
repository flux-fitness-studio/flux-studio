// TextPage: the shared look of the site's text pages (FLU-73): Privacy
// (/[locale]/privacy) and Policies (/[locale]/policies). Their text comes from
// Sanity (getTextPage); the pages fetch it and pass it here.
// - Like the landing page: Section and Heading, brand classes only
//   (docs/BRAND.md)
//   - pt-16 md:pt-20: the fixed Header's height, so the title never sits
//     under it (Section's own top spacing is only 48px on phones)
//   - max-w-2xl: a comfortable reading width, like the Coaches intro
// - The title (h1), the text (RichText), then when it was last updated
// - The date is written the way each language writes dates (British English,
//   Mexican Spanish: docs/DECISIONS.md), in UTC so it's the day Sanity says
//   whatever the server's time zone.
// Tests: TextPage.test.tsx

import type { PortableTextBlock } from "@portabletext/react";
import { Heading } from "@/components/ui/Heading";
import { RichText } from "@/components/ui/RichText";
import { Section } from "@/components/ui/Section";

const dateLocales: Record<string, string> = { en: "en-GB", es: "es-MX" };

// "2026-12-17" → "17 December 2026" (en) or "17 de diciembre de 2026" (es).
function formatDate(date: string, locale: string) {
  return new Intl.DateTimeFormat(dateLocales[locale] ?? "en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00Z`));
}

type TextPageProps = {
  locale: string; // "en" or "es"
  title: string;
  body: PortableTextBlock[];
  lastUpdated: string; // "2026-12-17"
  lastUpdatedLabel: string; // "Last updated" / "Última actualización"
};

export function TextPage({
  locale,
  title,
  body,
  lastUpdated,
  lastUpdatedLabel,
}: TextPageProps) {
  // "Last updated: " (the colon isn't in the dictionary, so it's added here,
  // outside the JSX: the lint rule only allows dictionary text in JSX).
  const label = `${lastUpdatedLabel}: `;
  return (
    <main className="pt-16 md:pt-20">
      <Section>
        <div className="flex max-w-2xl flex-col gap-8 md:gap-12">
          <Heading level={1}>{title}</Heading>
          <RichText value={body} />
          <p className="text-brand-black/70">
            {label}
            <time dateTime={lastUpdated}>
              {formatDate(lastUpdated, locale)}
            </time>
          </p>
        </div>
      </Section>
    </main>
  );
}
