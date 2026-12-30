// FeralFlowStrip: Feral Flow's logo and quote on sand, centred (FLU-130).
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { FeralFlowStrip } from "./FeralFlowStrip";

function renderStrip() {
  return render(
    <FeralFlowStrip
      quote="TEST QUOTE from Feral Flow"
      logoAlt="TEST FERAL FLOW LOGO"
    />,
  );
}

describe("FeralFlowStrip", () => {
  // The one sand background outside the Footer, on purpose.
  it("is a sand section", () => {
    renderStrip();
    const section = document.querySelector("section")!;
    expect(section.classList.contains("bg-brand-sand")).toBe(true);
  });

  it("shows the black Feral Flow logo with its alt text, above the quote", () => {
    renderStrip();
    const logo = screen.getByRole("img", { name: "TEST FERAL FLOW LOGO" });
    expect(decodeURIComponent(logo.getAttribute("src")!)).toContain(
      "feral-flow-logo-black.png",
    );
    const quote = screen.getByText(/TEST QUOTE/);
    expect(
      logo.compareDocumentPosition(quote) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("shows the quote large, in italics, in a blockquote, centred", () => {
    renderStrip();
    const blockquote = screen.getByText(/TEST QUOTE/).closest("blockquote")!;
    for (const name of ["italic", "text-[26px]", "md:text-[36px]"]) {
      expect(blockquote.classList.contains(name), name).toBe(true);
    }
    const column = blockquote.parentElement!.classList;
    expect(column.contains("items-center")).toBe(true);
    expect(column.contains("text-center")).toBe(true);
  });

  it("marks Feral Flow translate='no' in the quote", () => {
    renderStrip();
    expect(
      [...document.querySelectorAll("span[translate=no]")].map(
        (el) => el.textContent,
      ),
    ).toEqual(["Feral Flow"]);
  });

  // Browsers translate alt text too: the logo's alt is the business's name.
  it("marks the logo translate='no', so its alt text isn't translated", () => {
    renderStrip();
    expect(
      screen
        .getByRole("img", { name: "TEST FERAL FLOW LOGO" })
        .getAttribute("translate"),
    ).toBe("no");
  });
});
