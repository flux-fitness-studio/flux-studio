import { describe, expect, it, vi } from "vitest";
import { faqType } from "./faq";

// Finds one field of the form by its name.
function getField(name: string) {
  return faqType.fields.find((field) => field.name === name);
}

// Runs a field's validation with a fake rule, and reports whether it asked to be required.
function isRequired(name: string) {
  const rule = { required: vi.fn(() => rule), integer: vi.fn(() => rule) };
  const validation = getField(name)?.validation as
    ((r: typeof rule) => unknown) | undefined;
  validation?.(rule);
  return rule.required.mock.calls.length > 0;
}

describe("FAQ form", () => {
  it.each(["questionEn", "answerEn", "questionEs", "answerEs", "order"])(
    "has a required %s field",
    (name) => {
      expect(isRequired(name)).toBe(true);
    },
  );

  // Plain text, not rich text: the FAQ shows the answer as one paragraph.
  it.each(["answerEn", "answerEs"])("%s is a plain paragraph box", (name) => {
    expect(getField(name)?.type).toBe("text");
  });
});
