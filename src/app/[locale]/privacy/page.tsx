// Privacy notice (/en/privacy, /es/privacy, FLU-73): what data the site collects and why.
// Must be live before the AI chat goes public (the chat saves questions for
// 90 days, docs/DECISIONS.md 2026-12-14). Mexico requires an "aviso de
// privacidad"; the owner should have the text checked, not copied.
// The text is written in Sanity (Studio → Privacy, FLU-105) and shown by
// TextPage, like the other text page (Policies).
// - An unknown language, or no entry published yet: "page not found", so
//   nobody sees an empty page.
// - The tab title and search details: generateMetadata (src/lib/seo.ts).
// Tests: page.test.tsx
// Docs: node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/page.md
//       node_modules/next/dist/docs/01-app/03-api-reference/04-functions/generate-metadata.md

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TextPage } from "@/components/sections/TextPage";
import { getDictionary } from "@/lib/i18n";
import { getTextPage } from "@/lib/sanity/textPage";
import { pageMetadata } from "@/lib/seo";
import { studio } from "@/lib/site";

// params: { locale: "en" | "es" } from the URL. A Promise since Next.js 16.
type PrivacyPageProps = {
  params: Promise<{ locale: string }>;
};

// The dictionary and the Sanity entry for this language, or "page not found".
async function loadPage(params: PrivacyPageProps["params"]) {
  const { locale } = await params;
  const dict = await getDictionary(locale);
  if (!dict) notFound(); // /fr/privacy
  const content = await getTextPage("privacyPage", locale);
  if (!content) notFound(); // not published in the Studio yet
  return { locale, dict, content };
}

// The page's <head>: the tab title ("Sanity title | Flux Fitness Studio"),
// description, canonical and hreflang links, built like the home page's.
// Next.js calls this by its name and adds the tags itself. (getTextPage is
// cached, so asking again for the page doesn't ask Sanity twice.)
export async function generateMetadata({
  params,
}: PrivacyPageProps): Promise<Metadata> {
  const { locale, dict, content } = await loadPage(params);
  return pageMetadata(locale, dict, {
    path: "/privacy",
    title: `${content.title} | ${studio.name}`,
    description: dict.privacy.description,
  });
}

export default async function PrivacyPage({ params }: PrivacyPageProps) {
  const { locale, dict, content } = await loadPage(params);
  return (
    <TextPage
      locale={locale}
      title={content.title}
      body={content.body}
      lastUpdated={content.lastUpdated}
      lastUpdatedLabel={dict.privacy.lastUpdated}
    />
  );
}
