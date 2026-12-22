// Tests for the i18n helper (src/lib/i18n.ts): which languages the site
// supports, and loading the right dictionary for each one.
import { describe, expect, it } from "vitest";
import { getDictionary, hasLocale } from "./i18n";

describe("i18n", () => {
  it("hasLocale returns true for en and es", () => {
    expect(hasLocale("en")).toBe(true);
    expect(hasLocale("es")).toBe(true);
  });

  it("hasLocale returns false for other languages (e.g. fr)", () => {
    expect(hasLocale("fr")).toBe(false);
  });

  it("getDictionary returns the Spanish text for es", async () => {
    const dict = await getDictionary("es");
    expect(dict?.header.schedule).toBe("Horarios");
  });

  it("getDictionary returns null for other languages (e.g. fr)", async () => {
    expect(await getDictionary("fr")).toBeNull();
  });

  // FLU-108: the chat's quick replies are Schedule and Pricing only. The
  // Classes one was removed (there's no Classes page yet). Only the keys are
  // checked here; the wording is the studio's.
  it.each(["en", "es"])(
    "the %s chat has two quick replies: schedule and pricing",
    async (locale) => {
      const dict = await getDictionary(locale);
      expect(Object.keys(dict!.chat.chips)).toEqual(["schedule", "pricing"]);
    },
  );

  // The chat launcher's hover text ("Ask me anything" / "Pregúntame algo"),
  // shown instead of chat.launcher while the pill is hovered. Only checked to
  // be there and different; the wording is the studio's.
  it.each(["en", "es"])(
    "the %s chat has a launcherHover text, different from the launcher's",
    async (locale) => {
      const dict = await getDictionary(locale);
      const chat: Record<string, unknown> = dict!.chat;
      expect(typeof chat.launcherHover).toBe("string");
      expect((chat.launcherHover as string).trim()).not.toBe("");
      expect(chat.launcherHover).not.toBe(chat.launcher);
    },
  );
});
