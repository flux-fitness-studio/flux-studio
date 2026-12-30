// HeadCoachBadge: the black "Head coach" pill on the head coach's card and
// pop-up. Fake text only (CONTRIBUTING.md).
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { HeadCoachBadge } from "./HeadCoachBadge";

describe("HeadCoachBadge", () => {
  it("shows the label it's given", () => {
    render(<HeadCoachBadge label="TEST HEAD COACH" />);
    screen.getByText("TEST HEAD COACH");
  });

  // Black with white text, in the site's small all-caps label style.
  it("is a black pill with white, all-caps text", () => {
    render(<HeadCoachBadge label="TEST HEAD COACH" />);
    const badge = screen.getByText("TEST HEAD COACH");
    for (const name of [
      "rounded-full",
      "bg-brand-black",
      "text-brand-white",
      "uppercase",
    ]) {
      expect(badge.classList.contains(name), name).toBe(true);
    }
  });
});
