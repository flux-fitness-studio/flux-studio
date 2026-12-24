// Unit tests for the Section component covering children rendering, default white
// background, sand/black background variants, and optional id forwarding.

import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { Section } from "./Section";

describe("Section", () => {
  it("renders its children", () => {
    render(
      <Section>
        <p>Test content</p>
      </Section>,
    );
    screen.getByText("Test content");
  });

  it("uses the white background by default", () => {
    const { container } = render(
      <Section>
        <p>Test content</p>
      </Section>,
    );
    const section = container.querySelector("section");
    expect(section?.className).toContain("bg-brand-white");
  });

  it("uses the sand or black background when asked", () => {
    const { container: sandContainer } = render(
      <Section background="sand">
        <p>Sand content</p>
      </Section>,
    );
    const sandSection = sandContainer.querySelector("section");
    expect(sandSection?.className).toContain("bg-brand-sand");

    const { container: blackContainer } = render(
      <Section background="black">
        <p>Black content</p>
      </Section>,
    );
    const blackSection = blackContainer.querySelector("section");
    expect(blackSection?.className).toContain("bg-brand-black");
    expect(blackSection?.className).toContain("text-brand-white");
  });

  it("sets the id so in-page links work", () => {
    const { container } = render(
      <Section id="classes">
        <p>Classes</p>
      </Section>,
    );
    const section = container.querySelector("section");
    expect(section?.getAttribute("id")).toBe("classes");
  });

  // The chat button (ChatLauncher) looks for data-dark, to turn white over dark sections.
  it("is marked as dark only when its background is black", () => {
    const { container: black } = render(
      <Section background="black">
        <p>Black content</p>
      </Section>,
    );
    expect(black.querySelector("section")?.hasAttribute("data-dark")).toBe(
      true,
    );

    const { container: sand } = render(
      <Section background="sand">
        <p>Sand content</p>
      </Section>,
    );
    expect(sand.querySelector("section")?.hasAttribute("data-dark")).toBe(
      false,
    );

    const { container: white } = render(
      <Section>
        <p>White content</p>
      </Section>,
    );
    expect(white.querySelector("section")?.hasAttribute("data-dark")).toBe(
      false,
    );
  });
});
