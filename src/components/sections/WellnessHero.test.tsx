// WellnessHero: the top of the Wellness page (FLU-130): label, h1, intro,
// location link (Google Maps), Book a treatment and WhatsApp Feral Flow, and the arched
// photo. Fake text and links (CONTRIBUTING.md).
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { studio } from "@/lib/site";
import { WellnessHero } from "./WellnessHero";

function renderHero() {
  return render(
    <WellnessHero
      eyebrow="TEST LABEL · Feral Flow Holistic"
      location="TEST LOCATION"
      title="TEST TITLE"
      intro="TEST INTRO about Feral Flow Holistic"
      photo={{
        src: "https://cdn.sanity.io/images/p/d/hero.jpg",
        alt: "TEST HERO PHOTO",
      }}
      book={{ href: "https://www.fresha.com/test", label: "TEST BOOK" }}
      whatsapp={{
        href: "https://wa.me/521112223333",
        label: "TEST WHATSAPP Feral Flow",
      }}
    />,
  );
}

describe("WellnessHero", () => {
  it("shows the label, the page's only h1, the intro and the location", () => {
    renderHero();
    screen.getByText(/TEST LABEL/);
    screen.getByRole("heading", { level: 1, name: "TEST TITLE" });
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    screen.getByText(/TEST INTRO/);
    screen.getByText("TEST LOCATION");
  });

  // Kanami's PR #112 review: a link to the studio on Google Maps, not a pill.
  it("links the location to Google Maps in a new tab, underlined with a pin", () => {
    renderHero();
    const link = screen.getByRole("link", { name: "TEST LOCATION" });
    expect(link.getAttribute("href")).toBe(studio.googleMapsUrl);
    expect(link.getAttribute("target")).toBe("_blank");
    expect(link.getAttribute("rel")).toBe("noopener noreferrer");
    expect(link.classList.contains("underline")).toBe(true);
    expect(link.classList.contains("rounded-full")).toBe(false);
    expect(link.classList.contains("border")).toBe(false);
    const pin = link.querySelector("svg")!;
    expect(pin.getAttribute("aria-hidden")).toBe("true");
  });

  it("puts the text before the photo (phones), in the order of the mock-up", () => {
    renderHero();
    const parts = [
      screen.getByText(/TEST LABEL/),
      screen.getByRole("heading", { level: 1 }),
      screen.getByText(/TEST INTRO/),
      screen.getByText("TEST LOCATION"),
      screen.getByRole("link", { name: "TEST BOOK" }),
      screen.getByRole("img", { name: "TEST HERO PHOTO" }),
    ];
    for (let i = 1; i < parts.length; i++) {
      expect(
        parts[i - 1].compareDocumentPosition(parts[i]) &
          Node.DOCUMENT_POSITION_FOLLOWING,
        `part ${i} after ${i - 1}`,
      ).toBeTruthy();
    }
  });

  it("has Book a treatment (filled) and WhatsApp Feral Flow (outlined), both in a new tab", () => {
    renderHero();
    const book = screen.getByRole("link", { name: "TEST BOOK" });
    expect(book.getAttribute("href")).toBe("https://www.fresha.com/test");
    expect(book.getAttribute("target")).toBe("_blank");
    expect(book.classList.contains("bg-brand-black")).toBe(true);
    const whatsapp = screen.getByRole("link", {
      name: "TEST WHATSAPP Feral Flow",
    });
    expect(whatsapp.getAttribute("href")).toBe("https://wa.me/521112223333");
    expect(whatsapp.getAttribute("target")).toBe("_blank");
    expect(whatsapp.classList.contains("border-2")).toBe(true);
    expect(whatsapp.classList.contains("bg-brand-black")).toBe(false);
  });

  // Button is inline-flex: as separate flex items, the space before the
  // name was dropped ("WHATSAPPFERAL FLOW", seen in Chrome).
  it("keeps the WhatsApp label in one piece inside the button", () => {
    renderHero();
    const whatsapp = screen.getByRole("link", {
      name: "TEST WHATSAPP Feral Flow",
    });
    // One child (a <span>), not a piece of text beside the name's <span>.
    expect(whatsapp.childNodes).toHaveLength(1);
    expect(whatsapp.firstChild!.nodeName).toBe("SPAN");
    expect(whatsapp.textContent).toBe("TEST WHATSAPP Feral Flow");
  });

  it("shows the photo in the arch shape, loaded straight away, on the right on desktop", () => {
    renderHero();
    const photo = screen.getByRole("img", { name: "TEST HERO PHOTO" });
    expect(photo.getAttribute("loading")).toBe("eager");
    expect(
      photo.parentElement!.classList.contains(
        "rounded-[50%_50%_16px_16px/40%_40%_16px_16px]",
      ),
    ).toBe(true);
    // No hover zoom on the hero (treatment photos only).
    expect([...photo.classList].some((name) => name.includes("scale"))).toBe(
      false,
    );
    expect(photo.parentElement!.classList.contains("group/arch")).toBe(false);
    const grid = photo.closest(".grid")!.classList;
    expect(grid.contains("grid-cols-1")).toBe(true);
    expect(grid.contains("md:grid-cols-2")).toBe(true);
  });

  it("marks Feral Flow translate='no' in the label, intro and button", () => {
    renderHero();
    const kept = [...document.querySelectorAll("[translate=no]")].map(
      (el) => el.textContent,
    );
    expect(kept).toEqual([
      "Feral Flow Holistic",
      "Feral Flow Holistic",
      "Feral Flow",
    ]);
  });
});
