import { describe, expect, it, vi } from "vitest";
import { footerType } from "./footer";

// Finds one field of the form by its name.
function getField(name: string) {
  return footerType.fields.find((field) => field.name === name);
}

// Runs a field's validation with a fake rule, and says whether it asked for
// the field to be required.
function asksToBeRequired(field: { validation?: unknown } | undefined) {
  const rule = { required: vi.fn(() => rule) };
  const validation = field?.validation as
    ((r: typeof rule) => unknown) | undefined;
  validation?.(rule);
  return rule.required.mock.calls.length > 0;
}

describe("Footer form", () => {
  // Only the description: the links, Instagram and the © line stay in the
  // code. Two fields side by side, like the class descriptions.
  it("has the description in English and Spanish, with no language tabs", () => {
    expect(footerType.fields.map((field) => field.name)).toEqual([
      "descriptionEn",
      "descriptionEs",
    ]);
    expect("groups" in footerType).toBe(false);
  });

  it.each(["descriptionEn", "descriptionEs"])(
    "has %s as a required plain text box",
    (name) => {
      expect(getField(name)?.type).toBe("text");
      expect(asksToBeRequired(getField(name))).toBe(true);
    },
  );

  // The footer leaves room for one or two sentences next to the logo.
  it.each(["descriptionEn", "descriptionEs"])(
    "tells the owner to keep %s to one or two sentences",
    (name) => {
      expect(getField(name)?.description).toMatch(/one or two sentences/);
    },
  );
});
