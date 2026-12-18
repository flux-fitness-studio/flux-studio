import { describe, expect, it, vi } from "vitest";
import { pageText } from "./pageText";
import { policiesPageType } from "./policiesPage";

// Finds one field of the form by its name.
function getField(name: string) {
  return policiesPageType.fields.find((field) => field.name === name);
}

// Runs a field's validation with a fake rule, and returns the rule so a test
// can check what it asked for (required, at least).
function runValidation(name: string) {
  const rule = { required: vi.fn(() => rule), min: vi.fn(() => rule) };
  const validation = (getField(name) as { validation?: unknown } | undefined)
    ?.validation as ((r: typeof rule) => unknown) | undefined;
  validation?.(rule);
  return rule;
}

function isRequired(name: string) {
  return runValidation(name).required.mock.calls.length > 0;
}

describe("Policies page form", () => {
  it("has English and Español tabs", () => {
    expect(policiesPageType.groups?.map((group) => group.name)).toEqual([
      "en",
      "es",
    ]);
  });

  it.each([
    ["titleEn", "en"],
    ["bodyEn", "en"],
    ["titleEs", "es"],
    ["bodyEs", "es"],
  ])("has a required %s field on the %s tab", (name, tab) => {
    expect(getField(name)?.group).toBe(tab);
    expect(isRequired(name)).toBe(true);
  });

  // The same order as the Privacy page, so both forms feel the same.
  it("has these fields in this order", () => {
    expect(policiesPageType.fields.map((field) => field.name)).toEqual([
      "titleEn",
      "bodyEn",
      "titleEs",
      "bodyEs",
      "lastUpdated",
    ]);
  });

  // The same rich-text editor as the Privacy page (pageText.ts), so the
  // website can show both pages the same way. Its options are tested in
  // privacyPage.test.ts.
  it.each(["bodyEn", "bodyEs"])(
    "%s uses the shared rich-text editor",
    (name) => {
      const body = getField(name) as { type?: string; of?: unknown[] };
      expect(body?.type).toBe("array");
      expect(body?.of).toEqual([pageText]);
    },
  );

  // required() alone may let an empty list of blocks through, so the text
  // also needs at least 1 block (like About's photos).
  it.each(["bodyEn", "bodyEs"])("%s needs at least 1 block", (name) => {
    expect(runValidation(name).min).toHaveBeenCalledWith(1);
  });

  it("has a required Last updated date on both tabs", () => {
    const field = getField("lastUpdated");
    expect(field?.type).toBe("date");
    expect(field?.group).toEqual(["en", "es"]);
    expect(isRequired("lastUpdated")).toBe(true);
  });
});
