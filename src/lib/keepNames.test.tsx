// keepNames: brand and people's names inside text get translate="no", the
// rest stays plain text (FLU-77, FLU-130).
import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { keepNames, keptNames } from "./keepNames";

// Renders the result in a <p> and gives back the <p>.
function shown(text: string) {
  const { container } = render(<p>{keepNames(text)}</p>);
  return container.querySelector("p")!;
}

// The text of every part marked translate="no".
function kept(p: HTMLElement) {
  return [...p.querySelectorAll("[translate=no]")].map(
    (span) => span.textContent,
  );
}

describe("keepNames", () => {
  it("gives back text without any of the names as it is", () => {
    expect(keepNames("TEST plain text")).toBe("TEST plain text");
  });

  it.each(keptNames)("marks %s translate='no'", (name) => {
    const p = shown(`TEST before ${name} TEST after`);
    expect(kept(p)).toEqual([name]);
    // Nothing lost or added, spaces included.
    expect(p.textContent).toBe(`TEST before ${name} TEST after`);
  });

  it("keeps 'Feral Flow Holistic' together instead of only 'Feral Flow'", () => {
    expect(kept(shown("TEST Feral Flow Holistic TEST"))).toEqual([
      "Feral Flow Holistic",
    ]);
  });

  it("marks every name, more than once, at the start and end too", () => {
    const p = shown(
      "HennaBrows TEST Feral Flow TEST Synergy Nutrition TEST Feral Flow",
    );
    expect(kept(p)).toEqual([
      "HennaBrows",
      "Feral Flow",
      "Synergy Nutrition",
      "Feral Flow",
    ]);
    expect(p.textContent).toBe(
      "HennaBrows TEST Feral Flow TEST Synergy Nutrition TEST Feral Flow",
    );
  });

  it("leaves a name spelled differently as plain text", () => {
    expect(kept(shown("TEST feral flow and hennabrows"))).toEqual([]);
  });

  // Whole words only: a name inside a longer word is left alone, so a
  // translated page never gets half a word.
  it.each([
    "TEST Synergyx",
    "TEST Feral Flowers",
    "TEST HennaBrowsX",
    "TEST XHennaBrows",
    "TEST Feral Flow2",
    "TEST Feral Flowé",
    "TEST éHennaBrows",
  ])("leaves a name inside a longer word as plain text: %s", (text) => {
    const p = shown(text);
    expect(kept(p)).toEqual([]);
    expect(p.textContent).toBe(text);
  });

  it.each([
    ["Feral Flow's room", "Feral Flow"],
    ["(HennaBrows)", "HennaBrows"],
    ["TEST HennaBrows.", "HennaBrows"],
    ["TEST «Synergy Nutrition»", "Synergy Nutrition"],
    ["TEST Feral Flow Holistic’s", "Feral Flow Holistic"],
    ["TEST\nShawna Barker\nTEST", "Shawna Barker"],
  ])(
    "still marks a name next to punctuation or a line break: %j",
    (text, name) => {
      const p = shown(text);
      expect(kept(p)).toEqual([name]);
      expect(p.textContent).toBe(text);
    },
  );

  // "Synergy" (short for Synergy Nutrition, FLU-130) is a whole word here,
  // but "Nutrition" isn't: it's never cut out of "Nutritionist".
  it("keeps 'Synergy' but never splits 'Nutritionist'", () => {
    const p = shown("TEST Synergy Nutritionist");
    expect(kept(p)).toEqual(["Synergy"]);
    expect(p.textContent).toBe("TEST Synergy Nutritionist");
  });

  it("keeps 'Synergy Nutrition' together instead of only 'Synergy'", () => {
    expect(kept(shown("TEST Synergy Nutrition TEST"))).toEqual([
      "Synergy Nutrition",
    ]);
  });

  // "Feral Flow Holisticx" isn't the long name, but "Feral Flow" in it is a
  // whole word on its own.
  it("falls back to the shorter name when the longer one runs into a word", () => {
    expect(kept(shown("TEST Feral Flow Holisticx"))).toEqual(["Feral Flow"]);
  });

  it("keeps line breaks in the text", () => {
    expect(shown("TEST one\nFeral Flow\nTEST two").textContent).toBe(
      "TEST one\nFeral Flow\nTEST two",
    );
  });
});
