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

  // The motto on the video, the hook line, the page's main heading (the
  // keyword H1), the paragraph and the two buttons' words. No links: the
  // buttons always open Fitco's schedule and packages.
  const names = ["motto1", "motto2", "hook", "title", "body", "book", "prices"];
  it("has the hero's texts in each language, and nothing else", () => {
    expect(fields.map((field) => field.name)).toEqual([
      ...names.map((name) => `${name}En`),
      ...names.map((name) => `${name}Es`),
    ]);
  });

  it.each([
    ...names.map((name) => [`${name}En`, "en"]),
    ...names.map((name) => [`${name}Es`, "es"]),
  ])("has a required %s field on the %s tab", (name, tab) => {
    const field = getField(name);
    expect(field.group).toBe(tab);
    expect(rulesOf(field)).toContain("required");
  });

  it.each(["bodyEn", "bodyEs"])("%s is a paragraph box", (name) => {
    expect(getField(name).type).toBe("text");
  });

  // Longer words take more lines on phones (the motto and the hook), or
  // don't fit the buttons. A warning, so it can still be published.
  it.each([
    ["motto1En", 20],
    ["motto2Es", 20],
    ["hookEn", 40],
    ["hookEs", 40],
    ["titleEn", 70],
    ["titleEs", 70],
    ["bodyEn", 240],
    ["bodyEs", 240],
    ["bookEn", 20],
    ["pricesEs", 20],
  ])("warns when %s is over %i characters", (name, max) => {
    const field = getField(name);
    expect(maxOf(field)).toBe(max);
    expect(rulesOf(field)).toContain("warning");
  });
});
