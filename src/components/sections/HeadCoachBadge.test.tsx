// HeadCoachBadge: the "Head coach" label on the head coach's card and
// pop-up. Fake text only (CONTRIBUTING.md).
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { HeadCoachBadge } from "./HeadCoachBadge";

describe("HeadCoachBadge", () => {
  it("shows the label it's given", () => {
    render(<HeadCoachBadge label="TEST HEAD COACH" />);
    screen.getByText("TEST HEAD COACH");
  });

  // An italic line, like a job title, not the all-caps label style (it
  // looked like a second "Teaches" heading in the pop-up).
  it("is an italic line, not all caps", () => {
    render(<HeadCoachBadge label="TEST HEAD COACH" />);
    const badge = screen.getByText("TEST HEAD COACH");
    expect(badge.classList.contains("italic")).toBe(true);
    expect(badge.classList.contains("uppercase")).toBe(false);
  });

  // A rounded pill means a button on this site (Join Flux, View schedule),
  // and this isn't one, so no pill shape, fill or outline.
  it("doesn't look like a button: no pill, fill or outline", () => {
    render(<HeadCoachBadge label="TEST HEAD COACH" />);
    const classes = [...screen.getByText("TEST HEAD COACH").classList];
    expect(classes).not.toContain("rounded-full");
    expect(classes.filter((name) => name.startsWith("bg-"))).toEqual([]);
    expect(classes.filter((name) => name.startsWith("border"))).toEqual([]);
  });
});
