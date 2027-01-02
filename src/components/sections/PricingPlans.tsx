// PricingPlans: the Pricing page's cards, one per class pack or membership
// (FLU-144). Its own component so that, if Fitco's official Plans widget (Web
// Integrada) replaces our list later, it can sit in this one spot without
// touching the rest of the page.
// - Each card: name (h2), price in pesos, "valid for" line, description and
//   a Buy link. The highlighted pack is black, with a "Most popular" label
//   and a solid white button; the others have a quiet underlined link, and
//   the whole card is the link (01-02)
// - "Buy on Fitco ↗" opens the pack's Fitco buy link, or the Fitco plans
//   page without one, in the SAME tab (FLU-143), so the Back button returns
//   to Flux. The arrow is drawn and hidden from screen readers
// - The same sizes on phones and desktops (01-02): a 24px name, a 40px
//   price, MXN and the valid-for line at normal weight
// - Phones: one column. 768px: two. 1024px: three
// Tests: PricingPlans.test.tsx (the page's own tests cover it too)

import Link from "next/link";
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

// A plain card's link (01-02): quiet, a small underlined label rather than a
// black pill. Its ::after covers the whole card, so a tap anywhere on the
// card buys the pack, with still one link (one name, nothing nested). The
// focus ring goes round the card.
const quietLink =
  "inline-flex items-center text-label font-bold tracking-label uppercase underline decoration-1 underline-offset-4 md:text-label-lg after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-4 focus-visible:after:outline-brand-black";

// One pack's card. Highlighted: black, with white text and a solid white
// button (only the button is the link there).
function PlanCard({ plan, labels }: { plan: PricingPlan; labels: Labels }) {
  const colors = plan.highlight
    ? "bg-brand-black text-brand-white"
    : "border border-brand-sand";
  const href = plan.buyUrl ?? fitcoPackagesUrl;
  // "Buy on Fitco ↗", and the pack's name for screen readers only, so the
  // link says which pack it buys.
  const buyText = (
    <>
      {labels.buy} <span className="sr-only">{plan.name}</span>
      <FitcoArrow />
    </>
  );
  // relative: a plain card's link covers the whole card (quietLink).
  return (
    <li
      className={`relative flex flex-col gap-4 rounded-2xl p-6 md:p-8 ${colors}`}
    >
      {plan.highlight && (
        <p className="text-label font-bold tracking-label uppercase md:text-label-lg">
          {labels.highlight}
        </p>
      )}
      <Heading level={2} size="card">
        {plan.name}
      </Heading>
      <p className="flex items-baseline gap-2">
        <span className="font-heading text-heading-2">
          {formatPrice(plan.price)}
        </span>
        <span>{labels.currency}</span>
      </p>
      {plan.validFor && <p>{plan.validFor}</p>}
      {plan.description && <p>{plan.description}</p>}
      {/* mt-auto: the links line up at the bottom of each row of cards. */}
      <div className="mt-auto pt-2">
        {plan.highlight ? (
          <Button href={href} newTab={false} tone="light">
            {buyText}
          </Button>
        ) : (
          <Link href={href} className={quietLink}>
            {buyText}
          </Link>
        )}
      </div>
    </li>
  );
}
