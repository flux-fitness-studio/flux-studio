// Unit tests for FloatingButton: its link, staying in place on screen, and
// changing color with what's behind it.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";
import { FloatingButton } from "./FloatingButton";

// Adds a fake dark section and says where it is on the screen. jsdom (the fake
// browser the tests use) doesn't do layout, so every real position would be 0.
// By default it spans the whole 1280px-wide screen, like the Hero.
function addDarkSection(top: number, bottom: number, left = 0, right = 1280) {
  const section = document.createElement("div");
  section.setAttribute("data-dark", "");
  document.body.append(section);
  const spy = vi.spyOn(section, "getBoundingClientRect");
  const place = (t: number, b: number) =>
    spy.mockReturnValue({ top: t, bottom: b, left, right } as DOMRect);
  place(top, bottom);
  return place;
}

function getButton() {
  return screen.getByRole("link", { name: "Book a class" });
}

// Says how tall the button is. It sits 26px above the bottom of the 800px screen,
// 160px wide and centered on the 1280px screen (its middle is at x = 640).
function setButtonHeight(height: number) {
  vi.spyOn(
    HTMLAnchorElement.prototype,
    "getBoundingClientRect",
  ).mockReturnValue({
    top: 800 - 26 - height,
    height,
    left: 560,
    width: 160,
  } as DOMRect);
}

describe("FloatingButton", () => {
  beforeEach(() => {
    vi.stubGlobal("innerHeight", 800);
    setButtonHeight(64); // desktop
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    document.querySelectorAll("[data-dark]").forEach((el) => el.remove());
  });

  it("links to the address it is given", () => {
    render(
      <FloatingButton href="https://fitco.example.com" label="Book a class" />,
    );
    expect(getButton().getAttribute("href")).toBe("https://fitco.example.com");
  });

  it("stays in place at the bottom of the screen", () => {
    const { container } = render(
      <FloatingButton href="/en" label="Book a class" />,
    );
    const wrapper = container.firstElementChild;
    expect(wrapper?.className).toContain("fixed");
    expect(wrapper?.className).toContain("bottom-[26px]");
  });

  it("is white over a dark section", () => {
    addDarkSection(0, 800);
    render(<FloatingButton href="/en" label="Book a class" />);
    expect(getButton().className).toContain("bg-brand-white/90");
  });

  it("is black when there's no dark section behind it", () => {
    addDarkSection(-900, -100);
    render(<FloatingButton href="/en" label="Book a class" />);
    expect(getButton().className).toContain("bg-brand-black");
  });

  it("changes color when the page scrolls", () => {
    const place = addDarkSection(0, 800);
    render(<FloatingButton href="/en" label="Book a class" />);
    expect(getButton().className).toContain("bg-brand-white/90");

    place(-900, -100);
    act(() => {
      window.dispatchEvent(new Event("scroll"));
    });
    expect(getButton().className).toContain("bg-brand-black");
  });

  // On phones the button is 48px tall, so its middle is at 800 - 26 - 24 = 750.
  it("uses the middle of the phone-sized button, just past the dark section", () => {
    setButtonHeight(48);
    addDarkSection(0, 745);
    render(<FloatingButton href="/en" label="Book a class" />);
    expect(getButton().className).toContain("bg-brand-black");
  });

  it("uses the middle of the phone-sized button, just inside the dark section", () => {
    setButtonHeight(48);
    addDarkSection(0, 755);
    render(<FloatingButton href="/en" label="Book a class" />);
    expect(getButton().className).toContain("bg-brand-white/90");
  });

  // On desktop the Classes photo fills only the left column; the button is in the middle.
  it("is black when the dark section is beside it, not behind it", () => {
    addDarkSection(0, 800, 0, 600); // ends at x = 600, the button's middle is 640
    render(<FloatingButton href="/en" label="Book a class" />);
    expect(getButton().className).toContain("bg-brand-black");
  });
});
