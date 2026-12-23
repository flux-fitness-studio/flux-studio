import { describe, expect, it, vi } from "vitest";
import { classType } from "./class";

// Finds one field of the form by its name.
function getField(name: string) {
  return classType.fields.find((field) => field.name === name);
}

// Runs a field's validation with a fake rule, and returns the rule so a test
// can check what it asked for (required, whole number, at least, at most).
function runValidation(field: { validation?: unknown } | undefined) {
  const rule = {
    required: vi.fn(() => rule),
    integer: vi.fn(() => rule),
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

// The photos field: a list of images, each with its own alt text.
// One photo: an image with a hotspot and its own alt text fields.
type PhotoField = {
  type?: string;
  options?: { hotspot?: boolean };
  validation?: unknown;
  fields?: { name: string; validation?: unknown }[];
};

type PhotosField = {
  type?: string;
  of?: PhotoField[];
};

const photoOf = () => (getField("photos") as PhotosField | undefined)?.of?.[0];

describe("Class form", () => {
  // Class names stay in English on both languages (and are never translated),
  // so one name and no tabs, like the coach form. Text in both languages sits
  // side by side, like the photo alt text. Classes page fields in page order
  // (FLU-119).
  it("has these fields in this order", () => {
    expect(classType.fields.map((field) => field.name)).toEqual([
      "name",
      "photos",
      "categoryEn",
      "categoryEs",
      "durationMinutes",
      "cardTextEn",
      "cardTextEs",
      "cardPhoto",
      "descriptionEn",
      "descriptionEs",
      "whoForEn",
      "whoForEs",
      "sectionPhoto",
      "order",
    ]);
  });

  // One tab per place the class shows, not language tabs: English and
  // Spanish sit side by side.
  it("has a tab for the slideshow, the card and the section", () => {
    expect(classType.groups?.map((group) => group.name)).toEqual([
      "slideshow",
      "card",
      "section",
    ]);
  });

  it.each([
    "name",
    "photos",
    "categoryEn",
    "categoryEs",
    "cardTextEn",
    "cardTextEs",
    "cardPhoto",
    "descriptionEn",
    "descriptionEs",
    "whoForEn",
    "whoForEs",
    "sectionPhoto",
    "order",
  ])("has a required %s field", (name) => {
    expect(asksToBeRequired(getField(name))).toBe(true);
  });

  // A few sentences each, so a text box, not a one-line string.
  it.each([
    "cardTextEn",
    "cardTextEs",
    "descriptionEn",
    "descriptionEs",
    "whoForEn",
    "whoForEs",
  ])("has %s as a plain text box", (name) => {
    expect(getField(name)?.type).toBe("text");
  });

  it.each(["categoryEn", "categoryEs"])("has %s as plain text", (name) => {
    expect(getField(name)?.type).toBe("string");
  });

  // The description is now on the website (the class's section), and the AI
  // assistant still answers from it, so the owner is told both.
  it.each(["descriptionEn", "descriptionEs"])(
    "tells the owner %s is the section's paragraph and feeds the AI assistant",
    (name) => {
      const description = getField(name)?.description;
      expect(description).toMatch(/section|sección/);
      expect(description).toMatch(/AI assistant/);
    },
  );

  // The owner hasn't confirmed the length yet, so it can stay empty; when it's
  // filled in, it's a whole number of minutes.
  it("has an optional whole-number length in minutes", () => {
    const field = getField("durationMinutes");
    expect(field?.type).toBe("number");
    const rule = runValidation(field);
    expect(rule.required).not.toHaveBeenCalled();
    expect(rule.integer).toHaveBeenCalled();
    expect(rule.min).toHaveBeenCalledWith(1);
  });

  // Each field sits on the tab of the place it shows. Name and order matter
  // everywhere; category and length show on both the card and the section.
  it.each([
    ["name", ["slideshow", "card", "section"]],
    ["photos", "slideshow"],
    ["categoryEn", ["card", "section"]],
    ["categoryEs", ["card", "section"]],
    ["durationMinutes", ["card", "section"]],
    ["cardTextEn", "card"],
    ["cardTextEs", "card"],
    ["cardPhoto", "card"],
    ["descriptionEn", "section"],
    ["descriptionEs", "section"],
    ["whoForEn", "section"],
    ["whoForEs", "section"],
    ["sectionPhoto", "section"],
    ["order", ["slideshow", "card", "section"]],
  ])("puts %s on the %s tab", (name, group) => {
    expect((getField(name) as { group?: unknown } | undefined)?.group).toEqual(
      group,
    );
  });

  // The card and section photos: one uploaded photo each, with a hotspot and
  // alt text in both languages, like the slideshow photos.
  it.each(["cardPhoto", "sectionPhoto"])(
    "has %s as one photo with a hotspot and alt text in both languages",
    (name) => {
      const field = getField(name) as PhotoField | undefined;
      expect(field?.type).toBe("image");
      expect(field?.options?.hotspot).toBe(true);
      expect(field?.fields?.map((f) => f.name)).toEqual(["altEn", "altEs"]);
      expect(field?.fields?.every(asksToBeRequired)).toBe(true);
      expect(runValidation(field).assetRequired).toHaveBeenCalled();
    },
  );

  it("has a name as plain text", () => {
    expect(getField("name")?.type).toBe("string");
  });

  // The coaches' class checkboxes store this exact name, so renaming it here
  // alone would break the link. The owner can't fix that herself.
  it("tells the owner not to rename a class, and to ask Kanami", () => {
    const description = (getField("name") as { description?: string })
      .description;
    expect(description).toMatch(/Don't rename/);
    expect(description).toMatch(/Ask Kanami/);
  });

  // Each photo is its own card in the classes slideshow.
  it("has a list of 1 to 2 photos", () => {
    const photos = getField("photos") as PhotosField | undefined;
    expect(photos?.type).toBe("array");
    expect(photos?.of?.map((item) => item.type)).toEqual(["image"]);
    const rule = runValidation(getField("photos"));
    expect(rule.min).toHaveBeenCalledWith(1);
    expect(rule.max).toHaveBeenCalledWith(2);
  });

  // Without this, an entry with only alt text and no uploaded photo would
  // count toward the 1 to 2, so a class could publish with no real photo.
  it("needs an uploaded photo in every entry", () => {
    const rule = runValidation(photoOf());
    expect(rule.required).toHaveBeenCalled();
    expect(rule.assetRequired).toHaveBeenCalled();
  });

  // The photos are portrait but show square on the website, so the top and
  // bottom get cut. The hotspot lets the owner mark what must stay in frame.
  it("lets the owner choose what stays in frame when a photo is cropped", () => {
    expect(photoOf()?.options?.hotspot).toBe(true);
  });

  // Sanity's crop tool shows an oval, which looks like a crop shape but only
  // marks what must stay visible. The hint says the photos show square.
  it("explains the crop tool: shown square, check the Square preview", () => {
    const description = getField("photos")?.description;
    expect(description).toMatch(/shown square/);
    expect(description).toMatch(/Square preview/);
  });

  // Alt text describes each photo for screen readers and search engines.
  it("asks for each photo's alt text in both languages, both required", () => {
    expect(photoOf()?.fields?.map((field) => field.name)).toEqual([
      "altEn",
      "altEs",
    ]);
    expect(photoOf()?.fields?.every(asksToBeRequired)).toBe(true);
  });

  // 1 shows first, like the coaches.
  it("has a whole-number order", () => {
    expect(getField("order")?.type).toBe("number");
    expect(runValidation(getField("order")).integer).toHaveBeenCalled();
  });
});
