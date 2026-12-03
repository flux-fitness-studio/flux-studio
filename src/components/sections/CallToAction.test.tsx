import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import en from "@/dictionaries/en.json";
import { CallToAction } from "./CallToAction";
import { fitcoPackagesUrl } from "@/lib/site";

describe("CallToAction", () => {
  it("shows the line for visitors at a card-title size, not a section-title size", () => {
    render(<CallToAction dict={{ ...en.callToAction, title: "TEST TITLE" }} />);
    const title = screen.getByText("TEST TITLE");
    expect(title.className).toContain("text-heading-3");
    expect(title.className).not.toContain("text-heading-2");
  });
  it("has a See prices button linking to the Fitco packages", () => {
    render(<CallToAction dict={{ ...en.callToAction, cta: "TEST BUTTON" }} />);
    const button = screen.getByRole("link", { name: "TEST BUTTON" });
    expect(button.getAttribute("href")).toBe(fitcoPackagesUrl);
  });
  it("is white, so sand stays for the Footer", () => {
    const { container } = render(<CallToAction dict={en.callToAction} />);
    const section = container.querySelector("section");
    expect(section?.className).toContain("bg-brand-white");
    expect(section?.className).not.toContain("bg-brand-sand");
  });
});
