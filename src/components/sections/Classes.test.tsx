// TDD to-do list for Classes. Turn each it.todo into a real test, watch it fail,
// then write the code (see CONTRIBUTING → TDD).
import { describe, it } from "vitest";

// Compare against en.json (dict.classes) instead of typing the text out, like
// Hero.test.tsx does. Pass dict.classes.items in as the items prop (it has the
// same shape the Sanity classes will have).
describe("Classes", () => {
  it.todo("shows the section title and intro, with no label");
  it.todo("shows one card per item in the items prop (6)");
  it.todo('shows each card\'s class name as text, with translate="no"');
  it.todo("gives each card's photo its alt text");
  it.todo("puts each photo in a square frame (aspect-square)");
  it.todo("puts the cards inside the Marquee");
});
