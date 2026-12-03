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
  it.each(["name", "portrait", "classes", "order"])(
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

  // The classes live in the website's code, not in Sanity, so the owner ticks
  // them: a list of text values with fixed options shows up as checkboxes.
  it("picks classes with checkboxes of the three class names", () => {
    const classes = getField("classes") as {
      of?: { type: string }[];
      options?: { list?: { value: string }[] };
    };
    expect(classes.of?.[0]?.type).toBe("string");
    expect(classes.options?.list?.map((option) => option.value)).toEqual([
      "Bike & Beats",
      "Strength & Tempo",
      "Sculpt & Pulse",
    ]);
  });
});
