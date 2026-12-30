// Coaches page: the page title (h1) and intro at the top of /en/coaches and
// /es/coaches (mock-up in FLU-127, fields in FLU-126). There is only one of
// these; it sits in the Coaches folder (structure.ts). Each coach's card and
// pop-up come from the Coach entries.
// - English and Spanish each have their own tab, like the Classes page
// - The intro is a short paragraph, so a plain text box, not rich text
// Tests: coachesPage.test.ts
import { defineField, defineType } from "sanity";

export const coachesPageType = defineType({
  name: "coachesPage",
  title: "Coaches page: title and intro",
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
      description: 'The big heading, like "Meet the coaches".',
      type: "string",
      group: "en",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "introEn",
      title: "Intro",
      description:
        "The short paragraph under the title. Each coach's card and bio are under Coaches.",
      type: "text",
      rows: 4,
      group: "en",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "titleEs",
      title: "Título",
      description: 'El título grande, como "Conoce a los coaches".',
      type: "string",
      group: "es",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "introEs",
      title: "Introducción",
      description: "El párrafo corto debajo del título.",
      type: "text",
      rows: 4,
      group: "es",
      validation: (rule) => rule.required(),
    }),
  ],
  // How it's named in the Studio.
  preview: {
    prepare: () => ({ title: "Coaches page: title and intro" }),
  },
});
