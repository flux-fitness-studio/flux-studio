import { describe, expect, it, vi } from "vitest";
import { coachesSectionType } from "./coachesSection";

// Finds one field of the form by its name.
function getField(name: string) {
  return coachesSectionType.fields.find((field) => field.name === name);
}

// Runs a field's validation with a fake rule, and reports whether it asked to be required.
function isRequired(name: string) {
  const rule = { required: vi.fn(() => rule) };
  const validation = getField(name)?.validation as
    ((r: typeof rule) => unknown) | undefined;
  validation?.(rule);
  return rule.required.mock.calls.length > 0;
}

describe("Coaches section form", () => {
  it("has English and Español tabs", () => {
    expect(coachesSectionType.groups?.map((group) => group.name)).toEqual([
      "en",
      "es",
    ]);
  });

  it.each([
    ["titleEn", "en"],
    ["introEn", "en"],
    ["titleEs", "es"],
    ["introEs", "es"],
  ])("has a required %s field on the %s tab", (name, tab) => {
    expect(getField(name)?.group).toBe(tab);
    expect(isRequired(name)).toBe(true);
  });

  // Just a title and an intro, like the BLOK site: no small label above.
  it("has only a title and an intro in each language", () => {
    expect(coachesSectionType.fields.map((field) => field.name)).toEqual([
      "titleEn",
      "introEn",
      "titleEs",
      "introEs",
    ]);
  });

  // The intro is a few sentences beside the marquee, so a paragraph box.
  it.each(["introEn", "introEs"])("%s is a plain paragraph box", (name) => {
    expect(getField(name)?.type).toBe("text");
  });
});
