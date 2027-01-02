// FitcoArrow: the ↗ after "Book on Fitco" / "Buy on Fitco" (FLU-142/143).
import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { FitcoArrow } from "./FitcoArrow";

describe("FitcoArrow", () => {
  it("is a drawn arrow that screen readers skip", () => {
    const { container } = render(<FitcoArrow />);
    const svg = container.querySelector("svg");
    expect(svg?.getAttribute("aria-hidden")).toBe("true");
    expect(container.textContent).toBe("");
  });
});
