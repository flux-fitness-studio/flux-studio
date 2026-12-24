import { describe, expect, it, vi } from "vitest";
import { classesPageType } from "./classesPage";

// Finds one field of the form by its name.
function getField(name: string) {
  return classesPageType.fields.find((field) => field.name === name);
}

// Runs a field's validation with a fake rule, so a test can check it asked to
// be required.
function isRequired(name: string) {
  const rule = { required: vi.fn(() => rule) };
  const validation = getField(name)?.validation as
    ((r: typeof rule) => unknown) | undefined;
  validation?.(rule);
  return rule.required.mock.calls.length > 0;
}

describe("Classes page form", () => {
  it("has English and Español tabs", () => {
    expect(classesPageType.groups?.map((group) => group.name)).toEqual([
      "en",
      "es",
    ]);
  });

  // The names Tanisha's page (FLU-118) reads.
  it("has these fields in this order", () => {
    expect(classesPageType.fields.map((field) => field.name)).toEqual([
      "titleEn",
      "introEn",
      "titleEs",
      "introEs",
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

  // A heading is one line; the intro is a short paragraph.
  it("has one-line titles and paragraph intros", () => {
    expect(getField("titleEn")?.type).toBe("string");
    expect(getField("titleEs")?.type).toBe("string");
    expect(getField("introEn")?.type).toBe("text");
    expect(getField("introEs")?.type).toBe("text");
  });
});
