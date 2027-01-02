// Pricing page (/en/pricing, /es/pricing, FLU-144): Flux's class packs and
// memberships, in Flux's design, so "See prices" no longer drops visitors
// straight onto Fitco. Top to bottom:
//   1. A small "Prices" label and a sand line, the title (the only h1) with
//      the intro beside it on desktop (like the Classes page)
//   2. A card per pack: name, price in pesos, "valid for" line, description
//      and a Buy button. The highlighted pack is a black card with a "Most
//      popular" label
//   3. A small note: booking and payment open on Fitco (FLU-143)
// The title, intro and packs are written in Sanity (the pricingPage entry);
// the labels come from the dictionary (pricing).
// - Buying still happens on Fitco, in the SAME tab (FLU-143): each Buy button
//   opens the pack's Fitco buy link, or the Fitco plans page without one
// - No entry published yet: the dictionary's title and intro and a "See
//   prices on Fitco" button, instead of an empty page or "not found"
// - An unknown language: "page not found"
// - The tab title is fixed (Charlotte's, in the dictionary), so the metadata
//   doesn't need Sanity
// Tests: page.test.tsx
// Docs: node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/page.md
//       node_modules/next/dist/docs/01-app/03-api-reference/04-functions/generate-metadata.md

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Heading } from "@/components/ui/Heading";
import { Section } from "@/components/ui/Section";
import { type Dictionary, getDictionary } from "@/lib/i18n";
import { getPricingPage, type PricingPlan } from "@/lib/sanity/pricing";
import { pageMetadata } from "@/lib/seo";
import { fitcoPackagesUrl } from "@/lib/site";

// params: { locale: "en" | "es" } from the URL. A Promise since Next.js 16.
type PricingPageProps = {
  params: Promise<{ locale: string }>;
};

type Labels = Dictionary["pricing"];

// The dictionary for this language, or "page not found" (/fr/pricing).
async function loadDictionary(params: PricingPageProps["params"]) {
  const { locale } = await params;
  const dict = await getDictionary(locale);
  if (!dict) notFound();
  return { locale, dict };
}

// The page's <head>: Charlotte's tab title, the description, and the
// canonical and hreflang links (src/lib/seo.ts).
export async function generateMetadata({
  params,
}: PricingPageProps): Promise<Metadata> {
  const { locale, dict } = await loadDictionary(params);
  return pageMetadata(locale, dict, {
    path: "/pricing",
    title: dict.pricing.seoTitle,
    description: dict.pricing.description,
  });
}

// "$1,750": pesos with a comma every three digits, as Mexico writes them.
function formatPrice(price: number) {
  return `$${price.toLocaleString("en-US")}`;
}

// One pack's card. Highlighted: black, with white text and button.
function PlanCard({ plan, labels }: { plan: PricingPlan; labels: Labels }) {
  const colors = plan.highlight
    ? "bg-brand-black text-brand-white"
    : "border border-brand-sand";
  return (
    <li className={`flex flex-col gap-4 rounded-2xl p-6 md:p-8 ${colors}`}>
      {plan.highlight && (
        <p className="text-label font-bold tracking-label uppercase md:text-label-lg">
          {labels.highlight}
        </p>
      )}
      <Heading level={2} size="small">
        {plan.name}
      </Heading>
      <p className="flex items-baseline gap-2">
        <span className="font-heading text-heading-2 md:text-heading-2-lg">
          {formatPrice(plan.price)}
        </span>
        <span className="font-bold">{labels.currency}</span>
      </p>
      {plan.validFor && <p className="font-bold">{plan.validFor}</p>}
      {plan.description && <p>{plan.description}</p>}
      {/* mt-auto: the buttons line up at the bottom of each row of cards. */}
      <div className="mt-auto pt-2">
        <Button
          href={plan.buyUrl ?? fitcoPackagesUrl}
          newTab={false}
          tone={plan.highlight ? "light" : "dark"}
        >
          {labels.buy}
        </Button>
      </div>
    </li>
  );
}

export default async function PricingPage({ params }: PricingPageProps) {
  const { locale, dict } = await loadDictionary(params);
  const labels = dict.pricing;
  // null until Charlotte publishes the prices in the Studio.
  const content = await getPricingPage(locale);
  const note = <p className="text-[17px] md:text-[18px]">{labels.fitcoNote}</p>;

  return (
    // pt-16 md:pt-20: the fixed Header's height, so the title never sits
    // under it (like the Classes page).
    <main className="pt-16 md:pt-20">
      <Section>
        <div className="flex flex-col gap-section md:gap-section-lg">
          <div>
            <p className="text-label font-bold tracking-label uppercase md:text-label-lg">
              {labels.label}
            </p>
            <div
              aria-hidden="true"
              className="mt-5 mb-8 h-px bg-brand-sand md:mb-12"
            />
            {/* Phones: the title, then the intro. Desktop: side by side
                (7 parts to 5), lined up at the bottom. */}
            <div className="grid grid-cols-1 items-end gap-5 md:grid-cols-[7fr_5fr] md:gap-16">
              <Heading level={1}>{content?.title ?? labels.title}</Heading>
              <p>{content?.intro ?? labels.intro}</p>
            </div>
          </div>
          {content ? (
            <div className="flex flex-col gap-6">
              <ul className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                {content.plans.map((plan) => (
                  <PlanCard key={plan.key} plan={plan} labels={labels} />
                ))}
              </ul>
              {note}
            </div>
          ) : (
            <div className="flex flex-col items-start gap-4">
              <Button href={fitcoPackagesUrl} newTab={false}>
                {labels.seePrices}
              </Button>
              {note}
            </div>
          )}
        </div>
      </Section>
    </main>
  );
}
