// Coaches section: the heading and intro sentences shown beside the coaches
// marquee on the landing page. There is only one of these (not one per coach);
// it sits next to the coaches in the Studio's Coaches folder (structure.ts).
// - English and Spanish each have their own tab
// - The intro is plain text (a few sentences), not rich text
// Tests to write first: coachesSection.test.ts
import { defineField, defineType } from "sanity";

export const coachesSectionType = defineType({
  name: "coachesSection",
  title: "Coaches section",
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
      description: "A few sentences shown beside the coaches.",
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
      description: "Unas frases junto a los coaches.",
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
