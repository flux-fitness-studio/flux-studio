import { describe, expect, it } from "vitest";
import { whatsappPattern, wellnessPageType } from "./wellnessPage";

type Field = {
  name: string;
  type?: string;
  group?: string;
  validation?: unknown;
  options?: { hotspot?: boolean };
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
// asked for (required, regex, uri…), so a test can check them.
function rulesOf(field: Field) {
  const asked: string[] = [];
  const rule: unknown = new Proxy(
    {},
    {
      get: (_target, name) => () => {
        asked.push(String(name));
        return rule;
      },
    },
  );
  (field.validation as ((r: unknown) => unknown) | undefined)?.(rule);
  return asked;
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

  it("only takes https links for Fresha and Instagram", () => {
    expect(rulesOf(getField("freshaUrl"))).toContain("uri");
    expect(rulesOf(getField("instagramUrl"))).toContain("uri");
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
