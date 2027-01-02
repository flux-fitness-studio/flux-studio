// paragraphs: plain text from Sanity → one string per paragraph, split on
// blank lines (About's intro, 01-02).
import { describe, expect, it } from "vitest";
import { paragraphs } from "./paragraphs";

describe("paragraphs", () => {
  it("splits on a blank line", () => {
    expect(paragraphs("One.\n\nTwo.\n\nThree.")).toEqual([
      "One.",
      "Two.",
      "Three.",
    ]);
  });

  it("treats several empty lines, or lines with only spaces, as one break", () => {
    expect(paragraphs("One.\n\n\n\nTwo.\n  \t\nThree.")).toEqual([
      "One.",
      "Two.",
      "Three.",
    ]);
  });

  it("trims each part and drops empty ones", () => {
    expect(paragraphs("\n\n  One.  \n\n\n\n  Two.\n\n")).toEqual([
      "One.",
      "Two.",
    ]);
  });

  it("works with Windows line endings", () => {
    expect(paragraphs("One.\r\n\r\nTwo.")).toEqual(["One.", "Two."]);
  });

  it("keeps text with no blank line as one paragraph, single line breaks and all", () => {
    expect(paragraphs("One.\nStill one.")).toEqual(["One.\nStill one."]);
  });

  it("gives nothing for empty text", () => {
    expect(paragraphs("   \n\n ")).toEqual([]);
  });
});
