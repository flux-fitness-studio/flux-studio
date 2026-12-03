// Tests for the class cards in the Classes marquee (FLU-46): the 6 cards
// (photo + class name) in both dictionaries. The photos live in
// public/images/classes/.
import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import en from "./en.json";
import es from "./es.json";

const classNames = ["Bike & Beats", "Strength & Tempo", "Sculpt & Pulse"];

describe.each([
  ["en", en],
  ["es", es],
])("class cards (%s)", (_language, dict) => {
  const items = dict.classes.items;

  it("has 6 cards, two for each class", () => {
    expect(items).toHaveLength(6);
    for (const name of classNames) {
      expect(items.filter((item) => item.name === name)).toHaveLength(2);
    }
  });

  it("has a photo file for every card", () => {
    for (const item of items) {
      expect(existsSync(join(process.cwd(), "public", item.image))).toBe(true);
    }
  });

  it("describes every photo for screen readers", () => {
    for (const item of items) {
      expect(item.imageAlt.length).toBeGreaterThan(0);
    }
  });
});

it("uses the same photos in the same order in both languages", () => {
  const photos = (dict: typeof en) => dict.classes.items.map((i) => i.image);
  expect(photos(es)).toEqual(photos(en));
});
