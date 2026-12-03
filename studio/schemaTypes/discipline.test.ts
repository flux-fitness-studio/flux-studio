import { describe, expect, it, vi } from "vitest";
import { disciplineType } from "./discipline";

// Finds one field of the form by its name.
function getField(name: string) {
  return disciplineType.fields.find((field) => field.name === name);
}

// Runs a field's validation with a fake rule, and reports whether it asked to be required.
function isRequired(name: string) {
  const rule = { required: vi.fn(() => rule), integer: vi.fn(() => rule) };
  const validation = getField(name)?.validation as
    ((r: typeof rule) => unknown) | undefined;
  validation?.(rule);
  return rule.required.mock.calls.length > 0;
}

describe("Discipline form", () => {
  it.each([
    ["nameEn", "en"],
    ["descriptionEn", "en"],
    ["nameEs", "es"],
    ["descriptionEs", "es"],
    ["image", "shared"],
    ["order", "shared"],
  ])("has %s on the %s tab, and it's required", (name, tab) => {
    expect(getField(name)?.group).toBe(tab);
    expect(isRequired(name)).toBe(true);
  });

  it("has an English, a Spanish and a Shared tab", () => {
    expect(disciplineType.groups?.map((group) => group.name)).toEqual([
      "en",
      "es",
      "shared",
    ]);
  });

  it("asks for the photo's alt text in both languages", () => {
    const image = getField("image") as { fields?: { name: string }[] };
    expect(image.fields?.map((field) => field.name)).toEqual([
      "altEn",
      "altEs",
    ]);
  });
});
