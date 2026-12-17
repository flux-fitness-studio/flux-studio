// Policies page: the studio's policies at /en/policies and /es/policies
// (cancellations, late arrivals, refunds, what to bring). There is only one
// of these; it sits in the Policies folder (structure.ts).
// - The same shape as the Privacy page, so both forms feel the same
// - English and Spanish each have their own tab
// - The text is rich text (pageText.ts), the same editor as Privacy
// - "Last updated" is a date, the same in both languages, on both tabs.
// Tests to write first: policiesPage.test.ts
import { defineField, defineType } from "sanity";
import { pageText } from "./pageText";

export const policiesPageType = defineType({
  name: "policiesPage",
  title: "Policies page",
  type: "document",
  // The tabs at the top of the form.
  groups: [
    { name: "en", title: "English", default: true },
    { name: "es", title: "Español" },
  ],
  fields: [
    defineField({
      name: "titleEn",
      title: "Title",
      type: "string",
      group: "en",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "bodyEn",
      title: "Text",
      description:
        "All the policies. Use Subheading for each one's title (Cancellations, Late arrivals…).",
      type: "array",
      of: [pageText],
      group: "en",
      // At least 1 block: required() alone may let an empty list through.
      validation: (rule) => rule.required().min(1),
    }),
    defineField({
      name: "titleEs",
      title: "Título",
      type: "string",
      group: "es",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "bodyEs",
      title: "Texto",
      description:
        "Todas las políticas. Usa Subheading para el título de cada una (Cancelaciones, Llegadas tarde…).",
      type: "array",
      of: [pageText],
      group: "es",
      // At least 1 block: required() alone may let an empty list through.
      validation: (rule) => rule.required().min(1),
    }),
    defineField({
      name: "lastUpdated",
      title: "Last updated",
      description:
        "The date this version was published. Change it whenever the policies change.",
      type: "date",
      // On both tabs: a field with no tab would only show under "All fields".
      group: ["en", "es"],
      validation: (rule) => rule.required(),
    }),
  ],
  // How it's named in the Studio.
  preview: {
    prepare: () => ({ title: "Studio policies" }),
  },
});
