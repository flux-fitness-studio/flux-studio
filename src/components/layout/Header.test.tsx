import { afterEach, describe, expect, it, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";
import { fitcoPackagesUrl } from "@/lib/site";
import { Header } from "./Header";

// Adds a fake Hero and says where it is on the screen. jsdom doesnt do
// layout, so every real position would be 0 (same trick as FloatingButton.test.tsx)
function addHero(top: number) {
  const hero = document.createElement("section");
  hero.setAttribute("data-hero", "");
  document.body.append(hero);
  const spy = vi.spyOn(hero, "getBoundingClientRect");
  const place = (t: number) => {
    spy.mockReturnValue({ top: t, height: 800 } as DOMRect);
  };
  place(top);
  return place;
}

// Pretends the visitor scrolled, so the Header checks the Hero again
function scroll() {
  act(() => {
    window.dispatchEvent(new Event("scroll"));
  });
}

describe("Header", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    document.querySelectorAll("[data-hero").forEach((el) => {
      el.remove();
    });
  });

  it("shows the logo linking to the home page in the current language", () => {
    render(<Header locale="es" pricesLabel="Prices" />);
    const logo = screen.getByRole("link", { name: "Flux Fitness Studio" });
    expect(logo.getAttribute("href")).toBe("/es");
  });
  it("turns white halfway down the Hero", () => {
    const place = addHero(0);
    render(<Header locale="en" pricesLabel="Prices" />);
    place(-400);
    scroll();
    expect(screen.getByRole("banner").className).toContain("bg-brand-white");
  });
  it("turns clear again when scrolling back up", () => {
    const place = addHero(-400);
    render(<Header locale="en" pricesLabel="Prices" />);
    place(-100);
    scroll();
    expect(screen.getByRole("banner").className).toContain("bg-transparent");
  });
  it("is white on a page without a Hero", () => {
    render(<Header locale="en" pricesLabel="Prices" />);
    expect(screen.getByRole("banner").className).toContain("bg-brand-white");
  });
  it("links to the Fitco prices page in a new tab, next to the toggle", () => {
    render(<Header locale="es" pricesLabel="Precios" />);
    const prices = screen.getByRole("link", { name: "Precios" });
    expect(prices.getAttribute("href")).toBe(fitcoPackagesUrl);
    expect(prices.getAttribute("target")).toBe("_blank");
    expect(prices.getAttribute("rel")).toBe("noopener noreferrer");
  });
  it("shows the language toggle", () => {
    render(<Header locale="es" pricesLabel="Prices" />);
    screen.getByRole("link", { name: "ES", current: "page" });
  });
  it("is clear at the top of the Hero", () => {
    addHero(0);
    render(<Header locale="en" pricesLabel="Prices" />);
    expect(screen.getByRole("banner").className).toContain("bg-transparent");
  });
  it("turns clear when the Hero appears without a scroll", async () => {
    render(<Header locale="en" pricesLabel="Prices" />);
    await act(async () => {
      addHero(0);
    });
    expect(screen.getByRole("banner").className).toContain("bg-transparent");
  });
  it("turns white when the Hero goes away without a scroll", async () => {
    addHero(0);
    render(<Header locale="en" pricesLabel="Prices" />);
    await act(async () => {
      document.querySelector("[data-hero]")?.remove();
    });
    expect(screen.getByRole("banner").className).toContain("bg-brand-white");
  });
});
