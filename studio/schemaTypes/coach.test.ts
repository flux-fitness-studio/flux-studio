import { describe, expect, it, vi } from "vitest";
import { coachType } from "./coach";

// Finds one field of the form by its name.
function getField(name: string) {
  return coachType.fields.find((field) => field.name === name);
}

// Runs a field's validation with a fake rule, and reports whether it asked to be required.
function isRequired(name: string) {
  const rule = { required: vi.fn(() => rule), integer: vi.fn(() => rule) };
  const validation = getField(name)?.validation as
    ((r: typeof rule) => unknown) | undefined;
  validation?.(rule);
  return rule.required.mock.calls.length > 0;
}

describe("Coach form", () => {
  it.each(["name", "portrait", "disciplines", "order"])(
    "has a required %s field",
    (name) => {
      expect(isRequired(name)).toBe(true);
    },
  );

  it("asks for the portrait's alt text in both languages", () => {
    const portrait = getField("portrait") as { fields?: { name: string }[] };
    expect(portrait.fields?.map((field) => field.name)).toEqual([
      "altEn",
      "altEs",
    ]);
  });

  it("picks disciplines from the Discipline entries", () => {
    const disciplines = getField("disciplines") as {
      of?: { type: string; to?: { type: string }[] }[];
    };
    expect(disciplines.of?.[0]?.type).toBe("reference");
    expect(disciplines.of?.[0]?.to).toEqual([{ type: "discipline" }]);
  });
});
