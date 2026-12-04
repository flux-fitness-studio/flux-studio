import { describe, expect, it, vi } from "vitest";
import { coachType } from "./coach";

// Finds one field of the form by its name.
function getField(name: string) {
  return coachType.fields.find((field) => field.name === name);
}

// Runs a field's validation with a fake rule, and returns the rule so a test
// can check what it asked for (required, whole number, an uploaded photo).
function runValidation(name: string) {
  const rule = {
    required: vi.fn(() => rule),
    integer: vi.fn(() => rule),
    assetRequired: vi.fn(() => rule),
  };
  const validation = getField(name)?.validation as
    ((r: typeof rule) => unknown) | undefined;
  validation?.(rule);
  return rule;
}

function isRequired(name: string) {
  return runValidation(name).required.mock.calls.length > 0;
}

describe("Coach form", () => {
  it.each(["name", "portrait", "classes", "order"])(
    "has a required %s field",
    (name) => {
      expect(isRequired(name)).toBe(true);
    },
  );

  // Without this, a portrait with only alt text and no uploaded photo would
  // pass, so a coach could publish with no real photo.
  it("needs an uploaded portrait photo", () => {
    expect(runValidation("portrait").assetRequired).toHaveBeenCalled();
  });

  // Sanity's crop tool shows an oval, which looks like a crop shape but only
  // marks what must stay visible. The hint says the portrait shows as a circle.
  it("explains the crop tool: shown as a circle, check the Square preview", () => {
    const portrait = getField("portrait") as { description?: string };
    expect(portrait.description).toMatch(/shown as a circle/i);
    expect(portrait.description).toMatch(/Square preview/);
  });

  it("asks for the portrait's alt text in both languages", () => {
    const portrait = getField("portrait") as { fields?: { name: string }[] };
    expect(portrait.fields?.map((field) => field.name)).toEqual([
      "altEn",
      "altEs",
    ]);
  });

  // The owner ticks the classes from a fixed list of the three names (so the
  // 12 coaches don't need re-ticking): a list of text values with fixed
  // options shows up as checkboxes.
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
