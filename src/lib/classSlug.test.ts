// classSlug: turns a class name into the id of its section on the Classes
// page, so links like /en/classes#bike-and-beats land on it (FLU-118). The
// Home page's class cards and the Classes page both use it, so they always
// agree. Class names are never translated, so the slug is the same in both
// languages.
import { describe, expect, it } from "vitest";
import { classSlug } from "./classSlug";

describe("classSlug", () => {
  it.each([
    ["Bike & Beats", "bike-and-beats"],
    ["Sculpt & Pulse", "sculpt-and-pulse"],
    // Extra spaces and punctuation don't make empty parts or stray dashes.
    ["  Core   Flow! ", "core-flow"],
    ["HIIT / Strength", "hiit-strength"],
    // Accents are dropped, so the address stays plain.
    ["Café Ñandú", "cafe-nandu"],
  ])("%s → %s", (name, slug) => {
    expect(classSlug(name)).toBe(slug);
  });
});
