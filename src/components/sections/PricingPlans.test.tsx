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

  // One link per card. Its name says which pack (the pack name is read out,
  // not shown), so a list of the page's links makes sense on its own.
  function buyLink(name: string) {
    return cardOf(name).getByRole("link", {
      name: `${en.pricing.buy} ${name}`,
    });
  }

  it("opens the pack's buy link, or the Fitco plans page, in the same tab", () => {
    render(<PricingPlans plans={plans} labels={en.pricing} />);
    const first = buyLink("TEST PACK 1");
    const second = buyLink("TEST PACK 2");
    expect(first.getAttribute("href")).toBe("https://fitco.example.com/buy/1");
    expect(second.getAttribute("href")).toBe(fitcoPackagesUrl);
    expect(first.getAttribute("target")).toBeNull();
    expect(second.getAttribute("target")).toBeNull();
  });

  it("has exactly one link in each card", () => {
    render(<PricingPlans plans={plans} labels={en.pricing} />);
    for (const name of ["TEST PACK 1", "TEST PACK 2"]) {
      expect(cardOf(name).getAllByRole("link")).toHaveLength(1);
    }
  });

  // The hand-off to Fitco is obvious: "Buy on Fitco ↗". The arrow is drawn,
  // and hidden from screen readers.
  it("shows Buy on Fitco with a drawn arrow that screen readers skip", () => {
    render(<PricingPlans plans={plans} labels={en.pricing} />);
    for (const link of screen.getAllByRole("link")) {
      const shown = link.cloneNode(true) as HTMLElement;
      shown.querySelectorAll(".sr-only").forEach((hidden) => hidden.remove());
      expect(shown.textContent?.trim()).toBe(en.pricing.buy);
      expect(link.querySelector("svg")?.getAttribute("aria-hidden")).toBe(
        "true",
      );
    }
  });

  // 01-02: a plain card's link is quiet, a small underlined label, and the
  // whole card is the link (its ::after covers the card), with a focus ring
  // around the card.
  it("gives a plain card a quiet underlined label link that covers the whole card", () => {
    render(<PricingPlans plans={plans} labels={en.pricing} />);
    const link = buyLink("TEST PACK 1");
    for (const name of [
      "text-label",
      "tracking-label",
      "uppercase",
      "underline",
      "after:absolute",
      "after:inset-0",
      "after:rounded-2xl",
      "focus-visible:after:outline-2",
    ]) {
      expect(link.className).toContain(name);
    }
    expect(link.className).not.toContain("bg-brand-black");
    expect(link.className).not.toContain("rounded-full");
    expect(link.closest("li")?.className).toContain("relative");
  });

  // The black "Most popular" card keeps a solid white button.
  it("keeps a solid light button on the highlighted card", () => {
    render(<PricingPlans plans={plans} labels={en.pricing} />);
    const link = buyLink("TEST PACK 2");
    expect(link.className).toContain("rounded-full");
    expect(link.className).toContain("bg-brand-white/90");
  });

  // mt-auto: the links line up at the bottom of each row of cards.
  it("puts the buy link at the bottom of each card", () => {
    render(<PricingPlans plans={plans} labels={en.pricing} />);
    for (const name of ["TEST PACK 1", "TEST PACK 2"]) {
      expect(buyLink(name).parentElement?.className).toContain("mt-auto");
    }
  });

  // 01-02: desktop keeps the phone sizes: a 24px pack name, a 40px price, and
  // MXN and the valid-for line at normal weight.
  it("uses the phone sizes at every width", () => {
    render(<PricingPlans plans={plans} labels={en.pricing} />);
    const card = cardOf("TEST PACK 1");
    const name = card.getByRole("heading", { name: "TEST PACK 1" });
    expect(name.className).toContain("text-heading-3");
    expect(name.className).not.toContain("md:text-heading");
    const price = card.getByText("$1,750");
    expect(price.className).toContain("text-heading-2");
    expect(price.className).not.toContain("md:text-heading");
    expect(card.getByText(en.pricing.currency).className).not.toContain(
      "font-bold",
    );
    expect(card.getByText("TEST VALID 1").className).not.toContain("font-bold");
  });

  it("marks only the highlighted pack", () => {
    render(<PricingPlans plans={plans} labels={en.pricing} />);
    cardOf("TEST PACK 2").getByText(en.pricing.highlight);
    expect(cardOf("TEST PACK 1").queryByText(en.pricing.highlight)).toBeNull();
  });
});
