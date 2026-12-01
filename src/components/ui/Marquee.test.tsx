// Unit tests for the Marquee component.
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { Marquee } from "./Marquee";

describe("Marquee", () => {
  it("renders its children once to screen readers and hides the duplicated loop copy with aria-hidden", () => {
    const { container } = render(
      <Marquee>
        <h3>Pilates</h3>
        <h3>Sculpt</h3>
      </Marquee>,
    );

    // Screen readers only see one copy of each item.
    expect(screen.getAllByRole("heading", { name: "Pilates" })).toHaveLength(1);
    expect(screen.getAllByRole("heading", { name: "Sculpt" })).toHaveLength(1);

    // A duplicated copy exists in the DOM for the seamless loop, hidden from assistive tech.
    const hiddenCopy = container.querySelector('[aria-hidden="true"]');
    expect(hiddenCopy).not.toBeNull();
    expect(hiddenCopy?.textContent).toContain("Pilates");
    expect(hiddenCopy?.textContent).toContain("Sculpt");
  });
});
