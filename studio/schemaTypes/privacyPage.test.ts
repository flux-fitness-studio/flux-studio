import { describe, expect, it, vi } from "vitest";
import { privacyPageType } from "./privacyPage";

// Finds one field of the form by its name.
function getField(name: string) {
  return privacyPageType.fields.find((field) => field.name === name);
}

// Runs a field's validation with a fake rule, and returns the rule so a test
// can check what it asked for (required, which kinds of links).
function runValidation(field: { validation?: unknown } | undefined) {
  const rule = {
    required: vi.fn(() => rule),
    uri: vi.fn(() => rule),
  };
  const validation = field?.validation as
    ((r: typeof rule) => unknown) | undefined;
  validation?.(rule);
  return rule;
}

function isRequired(name: string) {
  return runValidation(getField(name)).required.mock.calls.length > 0;
}

// The rich-text body: a list of text blocks, with the styles, lists, bold
// and links the owner can use in the editor.
type BodyField = {
  type?: string;
  of?: {
    type?: string;
    styles?: { value: string }[];
    lists?: { value: string }[];
    marks?: {
      decorators?: { value: string }[];
      annotations?: {
        name?: string;
        fields?: { name: string; type?: string; validation?: unknown }[];
      }[];
    };
  }[];
};

function bodyBlock(name: string) {
  return (getField(name) as BodyField | undefined)?.of?.[0];
}

describe("Privacy page form", () => {
  it("has English and Español tabs", () => {
    expect(privacyPageType.groups?.map((group) => group.name)).toEqual([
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

  // Title and text per language, then the date last, at the bottom of both
  // tabs.
  it("has these fields in this order", () => {
    expect(privacyPageType.fields.map((field) => field.name)).toEqual([
      "titleEn",
      "bodyEn",
      "titleEs",
      "bodyEs",
      "lastUpdated",
    ]);
  });

  // The notice has subheadings, bullet lists, bold labels and an email
  // address, so a plain paragraph box can't hold it: rich text instead.
  it.each(["bodyEn", "bodyEs"])("%s is rich text", (name) => {
    const body = getField(name) as BodyField | undefined;
    expect(body?.type).toBe("array");
    expect(body?.of?.map((item) => item.type)).toEqual(["block"]);
  });

  // Only what the notice uses, so the website has fewer cases to show:
  // paragraphs and one level of subheading (the page title is its own field).
  it.each(["bodyEn", "bodyEs"])(
    "%s offers paragraphs and subheadings",
    (name) => {
      expect(bodyBlock(name)?.styles?.map((style) => style.value)).toEqual([
        "normal",
        "h2",
      ]);
    },
  );

  it.each(["bodyEn", "bodyEs"])("%s offers bullet lists", (name) => {
    expect(bodyBlock(name)?.lists?.map((list) => list.value)).toEqual([
      "bullet",
    ]);
  });

  it.each(["bodyEn", "bodyEs"])("%s offers bold", (name) => {
    expect(
      bodyBlock(name)?.marks?.decorators?.map((mark) => mark.value),
    ).toEqual(["strong"]);
  });

  // The privacy contact is an email address, so links must allow mailto:
  // (Sanity's links only allow http and https unless told otherwise).
  it.each(["bodyEn", "bodyEs"])(
    "%s offers links, including email links",
    (name) => {
      const link = bodyBlock(name)?.marks?.annotations?.[0];
      expect(link?.name).toBe("link");
      const href = link?.fields?.find((field) => field.name === "href");
      expect(href?.type).toBe("url");
      const rule = runValidation(href);
      expect(rule.uri).toHaveBeenCalledWith({
        scheme: ["http", "https", "mailto"],
      });
    },
  );

  // "Last updated" is a real date, the same in both languages, so the website
  // can show it in each language's format instead of it being typed twice.
  it("has a required Last updated date on both tabs", () => {
    const field = getField("lastUpdated");
    expect(field?.type).toBe("date");
    expect(field?.group).toEqual(["en", "es"]);
    expect(isRequired("lastUpdated")).toBe(true);
  });
});
