// classSlug: turns a class name into the id of its section on the Classes
// page (FLU-118), so /en/classes#bike-and-beats lands on Bike & Beats.
// The Home page's class cards, the Classes page's "See more ↓" links, its
// sections and its "Which class is right for you?" rows all use it, so they
// always agree. Class names are never translated, so the id is the same on
// /en and /es.
// - "&" becomes "and"; accents are dropped (é → e)
// - Anything else that isn't a letter or number becomes one dash, with none
//   at the start or end
// Tests: classSlug.test.ts
export function classSlug(name: string): string {
  return (
    name
      // "é" → "e" + its accent mark, then the accent marks are removed.
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/&/g, " and ")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
  );
}
