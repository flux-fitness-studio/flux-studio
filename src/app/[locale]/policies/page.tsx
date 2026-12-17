// Studio policies (/en/policies, /es/policies, FLU-73): cancellations, late arrivals,
// refunds, what to bring.
// The text is written in Sanity (Studio → Policies, FLU-105) and shown by
// TextPage, like the other text page (Privacy).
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
type PoliciesPageProps = {
  params: Promise<{ locale: string }>;
};

// The dictionary and the Sanity entry for this language, or "page not found".
async function loadPage(params: PoliciesPageProps["params"]) {
  const { locale } = await params;
  const dict = await getDictionary(locale);
  if (!dict) notFound(); // /fr/policies
  const content = await getTextPage("policiesPage", locale);
  if (!content) notFound(); // not published in the Studio yet
  return { locale, dict, content };
}

// The page's <head>: the tab title ("Sanity title | Flux Fitness Studio"),
// description, canonical and hreflang links, built like the home page's.
// Next.js calls this by its name and adds the tags itself. (getTextPage is
// cached, so asking again for the page doesn't ask Sanity twice.)
export async function generateMetadata({
  params,
}: PoliciesPageProps): Promise<Metadata> {
  const { locale, dict, content } = await loadPage(params);
  return pageMetadata(locale, dict, {
    path: "/policies",
    title: `${content.title} | ${studio.name}`,
    description: dict.policies.description,
  });
}

export default async function PoliciesPage({ params }: PoliciesPageProps) {
  const { locale, dict, content } = await loadPage(params);
  return (
    <TextPage
      locale={locale}
      title={content.title}
      body={content.body}
      lastUpdated={content.lastUpdated}
      lastUpdatedLabel={dict.policies.lastUpdated}
    />
  );
}
