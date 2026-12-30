import { describe, expect, it, vi } from "vitest";
import { coachType, onlyOneHeadCoach } from "./coach";

// Finds one field of the form by its name. Typed loosely, because the optional
// fun-fact fields have no `validation` at all.
function getField(name: string) {
  return coachType.fields.find((field) => field.name === name) as
    { type: string; validation?: unknown } | undefined;
}

// Runs a field's validation with a fake rule, and returns the rule so a test
// can check what it asked for (required, whole number, an uploaded photo).
function runValidation(name: string) {
  const rule = {
    required: vi.fn(() => rule),
    integer: vi.fn(() => rule),
    assetRequired: vi.fn(() => rule),
  };
  const validation = getField(name)?.validation as
    ((r: typeof rule) => unknown) | undefined;
  validation?.(rule);
  return rule;
}

function isRequired(name: string) {
  return runValidation(name).required.mock.calls.length > 0;
}

describe("Coach form", () => {
  it.each(["name", "portrait", "classes", "order", "bioEn", "bioEs"])(
    "has a required %s field",
    (name) => {
      expect(isRequired(name)).toBe(true);
    },
  );

  // The names the Coaches page (FLU-127) reads, after the existing fields.
  it("has these fields in this order", () => {
    expect(coachType.fields.map((field) => field.name)).toEqual([
      "name",
      "headCoach",
      "portrait",
      "classes",
      "order",
      "bioEn",
      "bioEs",
      "funFactEn",
      "funFactEs",
    ]);
  });

  // A bio is a short paragraph; a fun fact is one line.
  it("has paragraph bios and one-line fun facts", () => {
    expect(getField("bioEn")?.type).toBe("text");
    expect(getField("bioEs")?.type).toBe("text");
    expect(getField("funFactEn")?.type).toBe("string");
    expect(getField("funFactEs")?.type).toBe("string");
  });

  // A coach with no fun fact still publishes; the pop-up just skips it.
  it.each(["funFactEn", "funFactEs"])("%s is optional", (name) => {
    expect(getField(name)?.validation).toBeUndefined();
  });

  // Without this, a portrait with only alt text and no uploaded photo would
  // pass, so a coach could publish with no real photo.
  it("needs an uploaded portrait photo", () => {
    expect(runValidation("portrait").assetRequired).toHaveBeenCalled();
  });

  // Sanity's crop tool shows an oval, which looks like a crop shape but only
  // marks what must stay visible. The hint names both shapes the photo shows
  // in: a circle on the landing page, 4:5 on the Coaches page (FLU-127).
  it("explains the crop tool: a circle and 4:5, check Square and Portrait", () => {
    const portrait = getField("portrait") as { description?: string };
    expect(portrait.description).toMatch(/shown as a circle/i);
    expect(portrait.description).toMatch(/4:5/);
    expect(portrait.description).toMatch(/Square and Portrait previews/);
  });

  it("asks for the portrait's alt text in both languages", () => {
    const portrait = getField("portrait") as { fields?: { name: string }[] };
    expect(portrait.fields?.map((field) => field.name)).toEqual([
      "altEn",
      "altEs",
    ]);
  });

  // The owner ticks the classes from a fixed list of the three names (so the
  // 12 coaches don't need re-ticking): a list of text values with fixed
  // options shows up as checkboxes.
  it("picks classes with checkboxes of the three class names", () => {
    const classes = getField("classes") as {
      of?: { type: string }[];
      options?: { list?: { value: string }[] };
    };
    expect(classes.of?.[0]?.type).toBe("string");
    expect(classes.options?.list?.map((option) => option.value)).toEqual([
      "Bike & Beats",
      "Strength & Tempo",
      "Sculpt & Pulse",
    ]);
  });

  // The head coach (Mathias from 12-30, Mandy before him): a switch the
  // owner turns on or off, starting off for a new coach.
  it("has a Head coach switch, off for a new coach", () => {
    const headCoach = getField("headCoach") as {
      type: string;
      title?: string;
      initialValue?: unknown;
    };
    expect(headCoach.type).toBe("boolean");
    expect(headCoach.title).toBe("Head coach");
    expect(headCoach.initialValue).toBe(false);
  });

  // The Studio's list shows "Head coach" under their name.
  it("shows 'Head coach' under the head coach's name in the Studio's list", () => {
    const prepare = coachType.preview?.prepare as (
      value: Record<string, unknown>,
    ) => { title?: string; subtitle?: string };
    expect(prepare({ title: "Ana", headCoach: true }).subtitle).toBe(
      "Head coach",
    );
    expect(
      prepare({ title: "Leo", headCoach: false }).subtitle,
    ).toBeUndefined();
    expect(prepare({ title: "Leo" }).subtitle).toBeUndefined();
  });
});

// Only one head coach at a time. A fake Sanity client stands in for the
// Studio's: it answers with the other coaches that have the switch on.
describe("onlyOneHeadCoach", () => {
  function contextWith(othersOn: string[], id = "drafts.coach-ana") {
    const fetch = vi.fn(async () => othersOn);
    const context = {
      document: { _id: id, _type: "coach" },
      getClient: vi.fn(() => ({ fetch })),
    };
    return { context: context as never, fetch };
  }

  it("is fine when the switch is off, without asking Sanity", async () => {
    const { context, fetch } = contextWith(["Leo"]);
    expect(await onlyOneHeadCoach(false, context)).toBe(true);
    expect(await onlyOneHeadCoach(undefined, context)).toBe(true);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("is fine when no other coach has it on", async () => {
    const { context } = contextWith([]);
    expect(await onlyOneHeadCoach(true, context)).toBe(true);
  });

  it("names the coach who already has it on", async () => {
    const { context } = contextWith(["Leo"]);
    const result = await onlyOneHeadCoach(true, context);
    expect(result).toMatch(/only one head coach/i);
    expect(result).toContain("Leo");
  });

  // A coach's draft and published copy are both in Sanity: name them once.
  it("names each other coach once, even with a draft and a published copy", async () => {
    const { context } = contextWith(["Leo", "Leo"]);
    const result = (await onlyOneHeadCoach(true, context)) as string;
    expect(result.match(/Leo/g)).toHaveLength(1);
  });

  // This coach's own draft and published copy don't count as "another coach".
  it("leaves this coach's own draft and published copy out of the check", async () => {
    const { context, fetch } = contextWith([], "drafts.coach-ana");
    await onlyOneHeadCoach(true, context);
    expect(fetch).toHaveBeenCalledWith(
      expect.any(String),
      { id: "coach-ana", draftId: "drafts.coach-ana" },
      expect.anything(),
    );
  });

  // Since API version 2025-02-19 the client sees only published entries by
  // default. "raw" includes drafts, so another coach's unpublished draft
  // with the switch on is caught too (Copilot on #111).
  it("asks Sanity for drafts as well as published coaches", async () => {
    const { context, fetch } = contextWith([]);
    await onlyOneHeadCoach(true, context);
    expect(fetch).toHaveBeenCalledWith(expect.any(String), expect.anything(), {
      perspective: "raw",
    });
  });
});
