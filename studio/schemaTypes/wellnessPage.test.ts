import { describe, expect, it } from "vitest";
import { whatsappPattern, wellnessPageType } from "./wellnessPage";

type Field = {
  name: string;
  title?: string;
  description?: string;
  hidden?: boolean;
  type?: string;
  group?: string;
  validation?: unknown;
  options?: { hotspot?: boolean; collapsible?: boolean; collapsed?: boolean };
  fields?: Field[];
  of?: Field[];
};

const pageFields = wellnessPageType.fields as unknown as Field[];

// Finds one field by its name.
function getField(name: string, fields: Field[] = pageFields) {
  const field = fields.find((f) => f.name === name);
  if (!field) throw new Error(`No field named ${name}`);
  return field;
}

// Runs a field's validation with a fake rule that writes down which rules it
// asked for (required, regex, uri…) and what it passed them, so a test can
// check them.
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

// The number a field's max() was given, if any.
const maxOf = (field: Field) =>
  callsOf(field).find((call) => call.name === "max")?.args[0];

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

const isRequired = (field: Field) => rulesOf(field).includes("required");

// One treatment in the Treatments list, and its optional partner.
const treatmentFields = getField("sections").of?.[0]?.fields ?? [];
const partnerFields = getField("partner", treatmentFields).fields ?? [];

describe("Wellness page form", () => {
  it("has a tab for each part of the page, in page order", () => {
    expect(wellnessPageType.groups?.map((group) => group.name)).toEqual([
      "top",
      "strip",
      "treatments",
      "closing",
      "google",
    ]);
  });

  // The names the Wellness page (FLU-130) reads.
  it("has these fields in this order", () => {
    expect(pageFields.map((field) => field.name)).toEqual([
      "titleEn",
      "titleEs",
      "introEn",
      "introEs",
      "heroPhoto",
      "quoteEn",
      "quoteEs",
      "sections",
      "closingTitleEn",
      "closingTitleEs",
      "closingTextEn",
      "closingTextEs",
      "freshaUrl",
      "whatsapp",
      "instagramUrl",
      "seoTitleEn",
      "seoTitleEs",
      "seoDescriptionEn",
      "seoDescriptionEs",
    ]);
  });

  // A field with no tab only shows under "All fields", so the owner would
  // miss it.
  it("puts every field on a tab", () => {
    const tabs = wellnessPageType.groups?.map((group) => group.name);
    for (const field of pageFields) {
      expect(tabs).toContain(field.group);
    }
  });

  it("requires everything except Feral Flow's Instagram", () => {
    for (const field of pageFields) {
      expect(isRequired(field), field.name).toBe(field.name !== "instagramUrl");
    }
  });

  it("needs an uploaded hero photo with a hotspot and alt text", () => {
    const photo = getField("heroPhoto");
    expect(photo.options?.hotspot).toBe(true);
    expect(rulesOf(photo)).toContain("assetRequired");
    expect(photo.fields?.map((f) => f.name)).toEqual(["altEn", "altEs"]);
    expect(photo.fields?.every(isRequired)).toBe(true);
  });

  it("needs at least one treatment", () => {
    expect(rulesOf(getField("sections"))).toEqual(["required", "min"]);
  });

  // Google cuts off longer ones with "…". A warning, so it can still be
  // published.
  it.each([
    ["seoTitleEn", 60],
    ["seoTitleEs", 60],
    ["seoDescriptionEn", 160],
    ["seoDescriptionEs", 160],
  ])("warns when %s is over %i characters", (name, max) => {
    const field = getField(name);
    expect(maxOf(field)).toBe(max);
    expect(rulesOf(field)).toContain("warning");
    expect(isRequired(field)).toBe(true);
  });

  it("only takes https links for Fresha and Instagram", () => {
    expect(rulesOf(getField("freshaUrl"))).toContain("uri");
    expect(rulesOf(getField("instagramUrl"))).toContain("uri");
  });
});

// The owner looks for where each button's link goes: every field behind a
// button says so, and the partner's buttons aren't hidden in a folded box.
describe("finding the buttons' links", () => {
  it("names the last tab after its buttons", () => {
    const closing = wellnessPageType.groups?.find((g) => g.name === "closing");
    expect(closing?.title).toBe("Closing and buttons");
  });

  it.each(["freshaUrl", "whatsapp"])(
    "says which buttons %s is the link for",
    (name) => {
      expect(getField(name).description).toMatch(/button/i);
    },
  );

  // Nothing on the page shows Feral Flow's own Instagram: hidden, not
  // deleted, so the value saved in Sanity stays.
  it("hides Feral Flow's Instagram, which no button uses", () => {
    expect(getField("instagramUrl").hidden).toBe(true);
  });

  it("shows the partner box open, named for its buttons", () => {
    const partner = getField("partner", treatmentFields);
    expect(partner.title).toBe("Partner (their buttons)");
    expect(partner.options?.collapsed).toBe(false);
  });

  it.each(["whatsapp", "instagramUrl"])(
    "says the partner's %s is a button's link",
    (name) => {
      expect(getField(name, partnerFields).description).toMatch(/button/i);
    },
  );

  // The button words come from the site ("WhatsApp Synergy"), not the name.
  it("doesn't say the partner's name shows on the buttons", () => {
    expect(getField("name", partnerFields).description).not.toMatch(/button/i);
  });
});

describe("a treatment", () => {
  it("has a heading, paragraph, photo and optional partner", () => {
    expect(treatmentFields.map((field) => field.name)).toEqual([
      "titleEn",
      "titleEs",
      "textEn",
      "textEs",
      "photo",
      "partner",
    ]);
  });

  it("requires all but the partner", () => {
    for (const field of treatmentFields) {
      expect(isRequired(field), field.name).toBe(field.name !== "partner");
    }
  });

  it("needs an uploaded photo with a hotspot and alt text", () => {
    const photo = getField("photo", treatmentFields);
    expect(photo.options?.hotspot).toBe(true);
    expect(rulesOf(photo)).toContain("assetRequired");
    expect(photo.fields?.map((f) => f.name)).toEqual(["altEn", "altEs"]);
  });
});

describe("a treatment's partner (like Synergy Nutrition)", () => {
  it("has these fields in this order", () => {
    expect(partnerFields.map((field) => field.name)).toEqual([
      "name",
      "labelEn",
      "labelEs",
      "quoteEn",
      "quoteEs",
      "credit",
      "whatsapp",
      "instagramUrl",
    ]);
  });

  // The buttons need a name and a WhatsApp; the quote, credit and Instagram
  // are extras.
  it("requires the name, label and WhatsApp only", () => {
    const required = partnerFields.filter(isRequired).map((f) => f.name);
    expect(required).toEqual(["name", "labelEn", "labelEs", "whatsapp"]);
  });

  it("checks the WhatsApp number's format", () => {
    expect(rulesOf(getField("whatsapp", partnerFields))).toContain("regex");
  });

  // Otherwise one language's page silently has no quote.
  describe("quote: both languages or neither", () => {
    const quoteEn = getField("quoteEn", partnerFields);
    const quoteEs = getField("quoteEs", partnerFields);

    it("is fine with both or neither", () => {
      expect(
        customCheck(quoteEn, "Hi", { quoteEn: "Hi", quoteEs: "Hola" }),
      ).toBe(true);
      expect(
        customCheck(quoteEs, "Hola", { quoteEn: "Hi", quoteEs: "Hola" }),
      ).toBe(true);
      expect(customCheck(quoteEn, undefined, {})).toBe(true);
      expect(customCheck(quoteEs, undefined, {})).toBe(true);
    });

    it("asks for the English quote when only the Spanish one is filled in", () => {
      expect(customCheck(quoteEn, undefined, { quoteEs: "Hola" })).toMatch(
        /English/,
      );
    });

    it("asks for the Spanish quote when only the English one is filled in", () => {
      expect(
        customCheck(quoteEs, "  ", { quoteEn: "Hi", quoteEs: "  " }),
      ).toMatch(/Spanish/);
    });
  });
});

describe("WhatsApp number format", () => {
  it.each(["+52 954 182 2405", "+1 778 223 5701", "+529541822405"])(
    "accepts %s",
    (number) => {
      expect(whatsappPattern.test(number)).toBe(true);
    },
  );

  // A number can't end in a space: the WhatsApp link would break.
  it.each([
    "954 182 2405",
    "+1(778) 223-5701",
    "",
    "+",
    "+1 ",
    "+52 954 182 2405 ",
  ])("rejects %s", (number) => {
    expect(whatsappPattern.test(number)).toBe(false);
  });
});
