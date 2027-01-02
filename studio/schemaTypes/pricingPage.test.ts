// Pricing page form (FLU-144): the title, intro and the class packs and
// memberships on /en/pricing and /es/pricing.
import { describe, expect, it } from "vitest";
import { pricingPageType } from "./pricingPage";

type Field = {
  name: string;
  type?: string;
  validation?: unknown;
  initialValue?: unknown;
  fields?: Field[];
  of?: Field[];
};

const pageFields = pricingPageType.fields as unknown as Field[];

// Finds one field by its name.
function getField(name: string, fields: Field[] = pageFields) {
  const field = fields.find((f) => f.name === name);
  if (!field) throw new Error(`No field named ${name}`);
  return field;
}

// Runs a field's validation with a fake rule that writes down which rules it
// asked for (required, min, uri…) and what it passed them.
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
const isRequired = (field: Field) => rulesOf(field).includes("required");

// Runs a field's custom check, as Sanity would, with the value and the object
// it sits in.
function customCheck(field: Field, value: unknown, parent: object) {
  const check = callsOf(field).find((call) => call.name === "custom")
    ?.args[0] as
    | ((value: unknown, context: { parent: object }) => true | string)
    | undefined;
  if (!check) throw new Error(`${field.name} has no custom check`);
  return check(value, { parent });
}

// One pack or plan in the list.
const planFields = getField("plans").of?.[0]?.fields ?? [];
const planField = (name: string) => getField(name, planFields);

describe("Pricing page form (FLU-144)", () => {
  it("is a single document named pricingPage", () => {
    expect(pricingPageType.name).toBe("pricingPage");
    expect(pricingPageType.type).toBe("document");
  });

  it("has a title and intro in each language, then the packs", () => {
    expect(pageFields.map((field) => field.name)).toEqual([
      "titleEn",
      "titleEs",
      "introEn",
      "introEs",
      "plans",
    ]);
  });

  it.each(["titleEn", "titleEs", "introEn", "introEs"])(
    "%s is required",
    (name) => {
      expect(isRequired(getField(name))).toBe(true);
    },
  );

  it.each(["introEn", "introEs"])("%s is a paragraph box", (name) => {
    expect(getField(name).type).toBe("text");
  });

  it("needs at least one pack", () => {
    const plans = getField("plans");
    expect(plans.type).toBe("array");
    expect(rulesOf(plans)).toEqual(expect.arrayContaining(["required", "min"]));
  });

  // 01-02: only one pack can have the black "Most popular" card.
  describe("highlight: one pack at most", () => {
    const plans = getField("plans");
    const pack = (highlight?: boolean) => ({ _key: "k", highlight });

    it("accepts no highlighted pack, or one", () => {
      expect(customCheck(plans, [pack(), pack(false)], {})).toBe(true);
      expect(customCheck(plans, [pack(true), pack(false), pack()], {})).toBe(
        true,
      );
      expect(customCheck(plans, undefined, {})).toBe(true);
    });

    it("rejects more than one highlighted pack, with a clear message", () => {
      expect(customCheck(plans, [pack(true), pack(), pack(true)], {})).toBe(
        "Only one pack can be highlighted.",
      );
    });

    it("still needs at least one pack", () => {
      expect(rulesOf(plans)).toEqual(
        expect.arrayContaining(["required", "min", "custom"]),
      );
    });
  });

  describe("each pack", () => {
    it("has a name, price, description, valid-for line, buy link and highlight", () => {
      expect(planFields.map((field) => field.name)).toEqual([
        "nameEn",
        "nameEs",
        "price",
        "descriptionEn",
        "descriptionEs",
        "validForEn",
        "validForEs",
        "buyUrl",
        "highlight",
      ]);
    });

    it.each(["nameEn", "nameEs", "price"])("%s is required", (name) => {
      expect(isRequired(planField(name))).toBe(true);
    });

    // In Mexican pesos: a whole number, never below 0.
    it("has the price as a whole number of pesos, 0 or more", () => {
      const price = planField("price");
      expect(price.type).toBe("number");
      const calls = callsOf(price);
      expect(calls.map((call) => call.name)).toContain("integer");
      expect(calls.find((call) => call.name === "min")?.args[0]).toBe(0);
    });

    it.each(["descriptionEn", "descriptionEs", "validForEn", "validForEs"])(
      "%s is optional",
      (name) => {
        expect(isRequired(planField(name))).toBe(false);
      },
    );

    // With only one language, the other page would silently show nothing.
    it.each([
      ["descriptionEn", "descriptionEs"],
      ["descriptionEs", "descriptionEn"],
      ["validForEn", "validForEs"],
      ["validForEs", "validForEn"],
    ])("%s is needed once %s is filled in", (name, other) => {
      const field = planField(name);
      expect(customCheck(field, undefined, {})).toBe(true);
      expect(customCheck(field, "x", { [name]: "x", [other]: "y" })).toBe(true);
      expect(customCheck(field, " ", { [other]: "y" })).toMatch(/\w/);
    });

    it("takes only an https:// buy link, and it's optional", () => {
      const buyUrl = planField("buyUrl");
      expect(buyUrl.type).toBe("url");
      expect(isRequired(buyUrl)).toBe(false);
      const uri = callsOf(buyUrl).find((call) => call.name === "uri");
      expect(uri?.args[0]).toEqual({ scheme: ["https"] });
    });

    it("has a highlight switch, off by default", () => {
      const highlight = planField("highlight");
      expect(highlight.type).toBe("boolean");
      expect(highlight.initialValue).toBe(false);
    });
  });
});
