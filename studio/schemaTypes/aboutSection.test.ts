import { describe, expect, it, vi } from "vitest";
import { aboutSectionType } from "./aboutSection";

// Finds one field of the form by its name.
function getField(name: string) {
  return aboutSectionType.fields.find((field) => field.name === name);
}

// Runs a field's validation with a fake rule, and returns the rule so a test
// can check what it asked for (required, at least, at most).
function runValidation(field: { validation?: unknown } | undefined) {
  const rule = {
    required: vi.fn(() => rule),
    min: vi.fn(() => rule),
    max: vi.fn(() => rule),
    assetRequired: vi.fn(() => rule),
  };
  const validation = field?.validation as
    ((r: typeof rule) => unknown) | undefined;
  validation?.(rule);
  return rule;
}

function asksToBeRequired(field: { validation?: unknown } | undefined) {
  return runValidation(field).required.mock.calls.length > 0;
}

function isRequired(name: string) {
  return asksToBeRequired(getField(name));
}

// The photos field: a list of images, each with its own alt text.
type PhotosField = {
  type?: string;
  of?: {
    type?: string;
    options?: { hotspot?: boolean };
    validation?: unknown;
    fields?: { name: string; validation?: unknown }[];
  }[];
};

describe("About section form", () => {
  it("has English and Español tabs", () => {
    expect(aboutSectionType.groups?.map((group) => group.name)).toEqual([
      "en",
      "es",
    ]);
  });

  it.each([
    ["titleEn", "en"],
    ["introEn", "en"],
    ["titleEs", "es"],
    ["introEs", "es"],
  ])("has a required %s field on the %s tab", (name, tab) => {
    expect(getField(name)?.group).toBe(tab);
    expect(isRequired(name)).toBe(true);
  });

  // Title and intro (no paragraph: the intro already says it), then the
  // photos last, so they sit at the bottom of both tabs. No small label above
  // the title, like the BLOK site.
  it("has these fields in this order", () => {
    expect(aboutSectionType.fields.map((field) => field.name)).toEqual([
      "titleEn",
      "introEn",
      "titleEs",
      "introEs",
      "photos",
    ]);
  });

  // The website splits the intro on blank lines (01-02), so the form says so.
  it.each([
    ["introEn", "Leave a blank line between paragraphs."],
    ["introEs", "Deja una línea en blanco entre párrafos."],
  ])("%s says to leave a blank line between paragraphs", (name, hint) => {
    const description = (getField(name) as { description?: string })
      .description;
    expect(description).toContain(hint);
  });

  // The intro is a few sentences, so a paragraph box.
  it.each(["introEn", "introEs"])("%s is a plain paragraph box", (name) => {
    expect(getField(name)?.type).toBe("text");
  });

  // The website shows the first photo; a tap switches to the next. The owner
  // drags them into order in the Studio.
  it("has a list of photos", () => {
    const photos = getField("photos") as PhotosField | undefined;
    expect(photos?.type).toBe("array");
    expect(photos?.of?.map((item) => item.type)).toEqual(["image"]);
  });

  // At least 1 so the section is never empty; at most 4.
  it("needs 1 to 4 photos", () => {
    const rule = runValidation(getField("photos"));
    expect(rule.required).toHaveBeenCalled();
    expect(rule.min).toHaveBeenCalledWith(1);
    expect(rule.max).toHaveBeenCalledWith(4);
  });

  // The photos are the same in both languages, so they show on both tabs.
  // A field with no tab would only show under "All fields".
  it("shows the photos on both the English and Español tabs", () => {
    expect(getField("photos")?.group).toEqual(["en", "es"]);
  });

  // Without this, an entry with only alt text and no uploaded photo would
  // count toward the 1 to 4, so the section could publish with no real photo.
  it("needs an uploaded photo in every entry", () => {
    const photo = (getField("photos") as PhotosField | undefined)?.of?.[0];
    const rule = runValidation(photo);
    expect(rule.required).toHaveBeenCalled();
    expect(rule.assetRequired).toHaveBeenCalled();
  });

  // The photos are portrait but show square on the website, so the top and
  // bottom get cut. The hotspot lets the owner mark what must stay in frame.
  it("lets the owner choose what stays in frame when a photo is cropped", () => {
    const photo = (getField("photos") as PhotosField | undefined)?.of?.[0];
    expect(photo?.options?.hotspot).toBe(true);
  });

  // Sanity's crop tool shows an oval, which looks like a crop shape but only
  // marks what must stay visible. The hint says the photos show square.
  it("explains the crop tool: shown square, check the Square preview", () => {
    const description = (getField("photos") as { description?: string })
      .description;
    expect(description).toMatch(/shown square/);
    expect(description).toMatch(/Square preview/);
  });

  // Alt text describes each photo for screen readers and search engines,
  // like the coach portraits.
  it("asks for each photo's alt text in both languages, both required", () => {
    const photo = (getField("photos") as PhotosField | undefined)?.of?.[0];
    expect(photo?.fields?.map((field) => field.name)).toEqual([
      "altEn",
      "altEs",
    ]);
    expect(photo?.fields?.every(asksToBeRequired)).toBe(true);
  });
});
