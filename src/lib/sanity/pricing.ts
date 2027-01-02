// getPricingPage: the Pricing page's content from Sanity (FLU-144), in one
// language: the pricingPage entry (studio/schemaTypes/pricingPage.ts). The
// page (/en/pricing) shows it as cards.
// - The title, intro and the packs: name, price in pesos, optional
//   description, "valid for" line and Fitco buy link, and the highlight switch
// - Returns null until the entry is published with its title, intro and at
//   least one pack in this language. The page then shows the dictionary's
//   title and intro and a "See prices on Fitco" button. Text is never filled
//   in from the other language.
// - A pack with no name in this language or no price is left out: a card
//   without a price is worse than no card
// - A buy link that isn't https:// is left out (the page uses the Fitco plans
//   page instead)
// Tests: pricing.test.ts
// Docs: node_modules/next/dist/docs/01-app/01-getting-started/09-revalidating.md
import { cacheLife } from "next/cache";
import { sanityClient } from "./client";

export type PricingPageContent = {
  title: string;
  intro: string;
  plans: PricingPlan[];
};

// One pack or plan, in one language.
export type PricingPlan = {
  // Sanity's own key for the list item: unique, for React's key.
  key: string;
  name: string;
  // In Mexican pesos.
  price: number;
  description?: string;
  validFor?: string;
  // The pack's own page on Fitco. Without one, the page links to the plans.
  buyUrl?: string;
  highlight: boolean;
};

// The question to Sanity, in GROQ: the one Pricing page entry, or null if it
// isn't published.
const pricingPageQuery = `*[_id == "pricingPage"][0] {
  titleEn, titleEs, introEn, introEs,
  plans[] {
    _key, nameEn, nameEs, price,
    descriptionEn, descriptionEs, validForEn, validForEs,
    buyUrl, highlight
  }
}`;

type Text = string | null | undefined;

type PricingPageAnswer = {
  titleEn?: Text;
  titleEs?: Text;
  introEn?: Text;
  introEs?: Text;
  plans?:
    | {
        _key: string;
        nameEn?: Text;
        nameEs?: Text;
        price?: unknown;
        descriptionEn?: Text;
        descriptionEs?: Text;
        validForEn?: Text;
        validForEs?: Text;
        buyUrl?: Text;
        highlight?: boolean | null;
      }[]
    | null;
} | null;

// Text that isn't empty or only spaces.
function filled(value: Text): value is string {
  return typeof value === "string" && value.trim() !== "";
}

// A real price: a number, 0 or more.
function isPrice(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

export async function getPricingPage(
  locale: string,
): Promise<PricingPageContent | null> {
  // Saved and reused like getFaq: see the comment there (faq.ts).
  "use cache";
  cacheLife("minutes");

  const page = await sanityClient.fetch<PricingPageAnswer>(pricingPageQuery);
  if (!page) return null;
  const spanish = locale === "es";
  const pick = (en: Text, es: Text) => (spanish ? es : en);

  const title = pick(page.titleEn, page.titleEs);
  const intro = pick(page.introEn, page.introEs);
  if (!filled(title) || !filled(intro)) return null;

  const plans: PricingPlan[] = [];
  for (const plan of page.plans ?? []) {
    const name = pick(plan.nameEn, plan.nameEs);
    if (!filled(name) || !isPrice(plan.price)) continue;
    const description = pick(plan.descriptionEn, plan.descriptionEs);
    const validFor = pick(plan.validForEn, plan.validForEs);
    const buyUrl = plan.buyUrl;
    plans.push({
      key: plan._key,
      name,
      price: plan.price,
      ...(filled(description) ? { description } : {}),
      ...(filled(validFor) ? { validFor } : {}),
      ...(filled(buyUrl) && buyUrl.startsWith("https://") ? { buyUrl } : {}),
      highlight: plan.highlight === true,
    });
  }
  // No pack ready yet: the page shows the "See prices on Fitco" button.
  if (plans.length === 0) return null;

  return { title, intro, plans };
}
