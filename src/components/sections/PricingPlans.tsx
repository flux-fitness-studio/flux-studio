// PricingPlans: the Pricing page's cards, one per class pack or membership
// (FLU-144). Its own component so that, if Fitco's official Plans widget (Web
// Integrada) replaces our list later, it can sit in this one spot without
// touching the rest of the page.
// - Each card: name (h2), price in pesos, "valid for" line, description and
//   a Buy button. The highlighted pack is black, with a "Most popular" label
// - "Buy on Fitco ↗" opens the pack's Fitco buy link, or the Fitco plans
//   page without one, in the SAME tab (FLU-143), so the Back button returns
//   to Flux. The arrow is drawn and hidden from screen readers
// - Phones: one column. 768px: two. 1024px: three
// Tests: PricingPlans.test.tsx (the page's own tests cover it too)

import { Button } from "@/components/ui/Button";
import { Heading } from "@/components/ui/Heading";
import type { Dictionary } from "@/lib/i18n";
import type { PricingPlan } from "@/lib/sanity/pricing";
import { fitcoPackagesUrl } from "@/lib/site";
import { FitcoArrow } from "./FitcoArrow";

type Labels = Dictionary["pricing"];

type PricingPlansProps = {
  plans: PricingPlan[];
  labels: Labels;
};

export function PricingPlans({ plans, labels }: PricingPlansProps) {
  return (
    <ul className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
      {plans.map((plan) => (
        <PlanCard key={plan.key} plan={plan} labels={labels} />
      ))}
    </ul>
  );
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
          <FitcoArrow />
        </Button>
      </div>
    </li>
  );
}
