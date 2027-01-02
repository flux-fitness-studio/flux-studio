// Pricing page (FLU-144): everything on /en/pricing and /es/pricing, the class
// packs and memberships with their prices. There is only one of these; it
// sits in the Pricing folder (structure.ts).
// - A title and intro in each language, then one entry per pack or plan, in
//   page order (drag to reorder)
// - Each pack: its name, the price in Mexican pesos, an optional short
//   description and "valid for" line, an optional Fitco buy link, and a
//   highlight switch (a black card with a "Most popular" label)
// - Buying still happens on Fitco. Prices here are shown to visitors, so the
//   owner keeps them the same as Fitco's (docs/SANITY.md)
// - Until it's published, the page shows the dictionary's title and intro
//   and a "See prices on Fitco" button (src/dictionaries)
// Tests: pricingPage.test.ts
import {
  defineArrayMember,
  defineField,
  defineType,
  type StringRule,
  type TextRule,
} from "sanity";

// Only web addresses that start with https://.
const httpsOnly = { scheme: ["https"] };

// Text that isn't empty or only spaces.
const isFilled = (text: unknown) =>
  typeof text === "string" && text.trim() !== "";

// Optional, but in both languages or neither: with only one, the other
// language's page would silently show nothing there.
function needsBoth(other: string, message: string) {
  return (rule: StringRule | TextRule) =>
    rule.custom((value, context) => {
      const pack = context.parent as Record<string, unknown> | undefined;
      return isFilled(value) || !isFilled(pack?.[other]) ? true : message;
    });
}

// One pack at most on the black "Most popular" card (01-02): with two, the
// page would have two "Most popular" packs.
export function oneHighlightAtMost(plans: unknown): true | string {
  if (!Array.isArray(plans)) return true;
  const highlighted = plans.filter(
    (plan) => (plan as { highlight?: unknown } | null)?.highlight === true,
  );
  return highlighted.length > 1 ? "Only one pack can be highlighted." : true;
}

export const pricingPageType = defineType({
  name: "pricingPage",
  title: "Pricing page",
  type: "document",
  fields: [
    defineField({
      name: "titleEn",
      title: "Title (English)",
      description: 'The big heading, like "Class packs and memberships".',
      type: "string",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "titleEs",
      title: "Title (Spanish)",
      type: "string",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "introEn",
      title: "Intro (English)",
      description: "One or two lines under the title.",
      type: "text",
      rows: 3,
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "introEs",
      title: "Intro (Spanish)",
      type: "text",
      rows: 3,
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "plans",
      title: "Packs and memberships",
      description:
        "One entry per pack or plan, in page order (drag to reorder). Keep the prices the same as on Fitco.",
      type: "array",
      of: [
        defineArrayMember({
          name: "plan",
          title: "Pack or plan",
          type: "object",
          fields: [
            defineField({
              name: "nameEn",
              title: "Name (English)",
              description: 'Like "10-class pack".',
              type: "string",
              validation: (rule) => rule.required(),
            }),
            defineField({
              name: "nameEs",
              title: "Name (Spanish)",
              type: "string",
              validation: (rule) => rule.required(),
            }),
            defineField({
              name: "price",
              title: "Price (MXN)",
              description:
                'In Mexican pesos, numbers only: 1750, not "$1,750". The same as on Fitco.',
              type: "number",
              validation: (rule) => rule.required().integer().min(0),
            }),
            defineField({
              name: "descriptionEn",
              title: "Short description (English, optional)",
              description: 'One line, like "Includes a Flux card".',
              type: "text",
              rows: 2,
              validation: needsBoth(
                "descriptionEs",
                "Add the English too, or the English page shows no description.",
              ),
            }),
            defineField({
              name: "descriptionEs",
              title: "Short description (Spanish, optional)",
              type: "text",
              rows: 2,
              validation: needsBoth(
                "descriptionEn",
                "Add the Spanish too, or the Spanish page shows no description.",
              ),
            }),
            defineField({
              name: "validForEn",
              title: "Valid for (English, optional)",
              description:
                'Like "Valid for 2 months" or "Per month, 6 months".',
              type: "string",
              validation: needsBoth(
                "validForEs",
                'Add the English too, or the English page shows no "valid for" line.',
              ),
            }),
            defineField({
              name: "validForEs",
              title: "Valid for (Spanish, optional)",
              type: "string",
              validation: needsBoth(
                "validForEn",
                'Add the Spanish too, or the Spanish page shows no "valid for" line.',
              ),
            }),
            defineField({
              name: "buyUrl",
              title: "Fitco buy link (optional)",
              description:
                "The pack's own page on Fitco, like https://flux.fitcolatam.com/buy/12345. Empty: the button opens the Fitco plans page.",
              type: "url",
              validation: (rule) => rule.uri(httpsOnly),
            }),
            defineField({
              name: "highlight",
              title: "Highlight",
              description:
                'Shows this pack on a black card with a "Most popular" label. Only one pack can have it.',
              type: "boolean",
              initialValue: false,
            }),
          ],
          // How each pack is named in the list: "10-class pack", "$1750 MXN".
          preview: {
            select: { title: "nameEn", price: "price" },
            prepare: ({ title, price }) => ({
              title,
              subtitle: typeof price === "number" ? `$${price} MXN` : undefined,
            }),
          },
        }),
      ],
      validation: (rule) => rule.required().min(1).custom(oneHighlightAtMost),
    }),
  ],
  // How it's named in the Studio.
  preview: {
    prepare: () => ({ title: "Pricing page" }),
  },
});
