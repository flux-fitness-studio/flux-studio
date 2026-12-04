// About section: the heading and intro sentences at the top of the About
// section on the landing page. There is only one of these. The paragraph and
// photo get added with FLU-45; it sits in the About folder (structure.ts).
// - English and Spanish each have their own tab
// - The intro is plain text (a few sentences), not rich text
// Tests to write first: aboutSection.test.ts
import { defineField, defineType } from "sanity";

export const aboutSectionType = defineType({
  name: "aboutSection",
  title: "About section",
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
      name: "introEn",
      title: "Intro",
      description: "A few sentences shown under the title.",
      type: "text",
      rows: 4,
      group: "en",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "titleEs",
      title: "Título",
      type: "string",
      group: "es",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "introEs",
      title: "Introducción",
      description: "Unas frases debajo del título.",
      type: "text",
      rows: 4,
      group: "es",
      validation: (rule) => rule.required(),
    }),
  ],
  // How it's named in the Studio.
  preview: {
    prepare: () => ({ title: "Section heading" }),
  },
});
