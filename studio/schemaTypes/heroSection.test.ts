import { describe, expect, it } from "vitest";
import { heroSectionType } from "./heroSection";

type Field = {
  name: string;
  type?: string;
  group?: string;
  validation?: unknown;
};

const fields = heroSectionType.fields as unknown as Field[];

// Finds one field of the form by its name.
function getField(name: string) {
  const field = fields.find((f) => f.name === name);
  if (!field) throw new Error(`No field named ${name}`);
  return field;
}

// Runs a field's validation with a fake rule that writes down which rules it
// asked for (required, max, warning…) and what it passed them.
function callsOf(field: Field) {
  const calls: { name: string; args: unknown[] }[] = [];
  const rule: unknown = new Proxy(
    {},
    {
      get:
        (_target, name) =>
        (...args: unknown[]) => {
          calls.push({ name: String(name), args });
          return rule;
        },
    },
  );
  (field.validation as ((r: unknown) => unknown) | undefined)?.(rule);
  return calls;
}

const rulesOf = (field: Field) => callsOf(field).map((call) => call.name);
const maxOf = (field: Field) =>
  callsOf(field).find((call) => call.name === "max")?.args[0];

describe("Hero section form (FLU-141)", () => {
  it("has English and Español tabs", () => {
    expect(heroSectionType.groups?.map((group) => group.name)).toEqual([
      "en",
      "es",
    ]);
  });

  // The small line, the page's main heading, the line under it and the
  // button's words. No link: the button always opens the Fitco schedule.
  it("has the four hero texts in each language, and nothing else", () => {
    expect(fields.map((field) => field.name)).toEqual([
      "eyebrowEn",
      "titleEn",
      "bodyEn",
      "buttonEn",
      "eyebrowEs",
      "titleEs",
      "bodyEs",
      "buttonEs",
    ]);
  });

  it.each([
    ["eyebrowEn", "en"],
    ["titleEn", "en"],
    ["bodyEn", "en"],
    ["buttonEn", "en"],
    ["eyebrowEs", "es"],
    ["titleEs", "es"],
    ["bodyEs", "es"],
    ["buttonEs", "es"],
  ])("has a required %s field on the %s tab", (name, tab) => {
    const field = getField(name);
    expect(field.group).toBe(tab);
    expect(rulesOf(field)).toContain("required");
  });

  it.each(["bodyEn", "bodyEs"])("%s is a paragraph box", (name) => {
    expect(getField(name).type).toBe("text");
  });

  // Longer text pushes Book a class down on phones, under the chat button,
  // or doesn't fit the button. A warning, so it can still be published.
  it.each([
    ["titleEn", 70],
    ["titleEs", 70],
    ["bodyEn", 240],
    ["bodyEs", 240],
    ["buttonEn", 20],
    ["buttonEs", 20],
  ])("warns when %s is over %i characters", (name, max) => {
    const field = getField(name);
    expect(maxOf(field)).toBe(max);
    expect(rulesOf(field)).toContain("warning");
  });
});
