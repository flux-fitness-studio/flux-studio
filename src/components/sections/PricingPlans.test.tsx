// PricingPlans (FLU-144): the Pricing page's cards, one per pack, in their
// own component so a Fitco widget (Web Integrada) could take their place
// later without touching the page. Buy opens Fitco in the same tab (FLU-143).
// The packs here are fake ones (CONTRIBUTING.md).
import { describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import en from "@/dictionaries/en.json";
import type { PricingPlan } from "@/lib/sanity/pricing";
import { fitcoPackagesUrl } from "@/lib/site";
import { PricingPlans } from "./PricingPlans";

const plans: PricingPlan[] = [
  {
    key: "k1",
    name: "TEST PACK 1",
    price: 1750,
    description: "TEST DESCRIPTION 1",
    validFor: "TEST VALID 1",
    buyUrl: "https://fitco.example.com/buy/1",
    highlight: false,
  },
  { key: "k2", name: "TEST PACK 2", price: 250, highlight: true },
];

function cardOf(name: string) {
  const card = screen.getByRole("heading", { name }).closest("li");
  if (!card) throw new Error(`${name} isn't in a card`);
  return within(card);
}

describe("PricingPlans", () => {
  it("shows a card per pack with its name (h2), price, description and valid-for line", () => {
    render(<PricingPlans plans={plans} labels={en.pricing} />);
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    const card = cardOf("TEST PACK 1");
    expect(card.getByRole("heading", { name: "TEST PACK 1" }).tagName).toBe(
      "H2",
    );
    card.getByText("$1,750");
    card.getByText(en.pricing.currency);
    card.getByText("TEST DESCRIPTION 1");
    card.getByText("TEST VALID 1");
  });

  it("opens the pack's buy link, or the Fitco plans page, in the same tab", () => {
    render(<PricingPlans plans={plans} labels={en.pricing} />);
    const first = cardOf("TEST PACK 1").getByRole("link", {
      name: en.pricing.buy,
    });
    const second = cardOf("TEST PACK 2").getByRole("link", {
      name: en.pricing.buy,
    });
    expect(first.getAttribute("href")).toBe("https://fitco.example.com/buy/1");
    expect(second.getAttribute("href")).toBe(fitcoPackagesUrl);
    expect(first.getAttribute("target")).toBeNull();
    expect(second.getAttribute("target")).toBeNull();
  });

  // The hand-off to Fitco is obvious: "Buy on Fitco ↗". The arrow is drawn,
  // and hidden from screen readers.
  it("says Buy on Fitco with a drawn arrow that screen readers skip", () => {
    render(<PricingPlans plans={plans} labels={en.pricing} />);
    for (const link of screen.getAllByRole("link")) {
      expect(link.textContent).toBe(en.pricing.buy);
      expect(link.querySelector("svg")?.getAttribute("aria-hidden")).toBe(
        "true",
      );
    }
  });

  it("marks only the highlighted pack", () => {
    render(<PricingPlans plans={plans} labels={en.pricing} />);
    cardOf("TEST PACK 2").getByText(en.pricing.highlight);
    expect(cardOf("TEST PACK 1").queryByText(en.pricing.highlight)).toBeNull();
  });
});
