// About section: the heading, intro, and photos of the About section on the
// landing page. There is only one of these; it sits in the About folder
// (structure.ts).
// - English and Spanish each have their own tab
// - The intro is plain text (a few sentences), not rich text
// - 1 to 4 photos, the same in both languages, so they show on both tabs.
//   The website shows the first one; a tap switches to the next.
// Tests to write first: aboutSection.test.ts
import { defineArrayMember, defineField, defineType } from "sanity";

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
      description:
        "A few sentences shown under the title. Leave a blank line between paragraphs.",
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
      description:
        "Unas frases debajo del título. Deja una línea en blanco entre párrafos.",
      type: "text",
      rows: 4,
      group: "es",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "photos",
      title: "Photos",
      description:
        "1 to 4 photos of the studio, shown square on the website. The first one shows first; drag to reorder. To choose what stays in the square: open a photo, click the crop icon, drag the circle over what matters, and check the Square preview.",
      type: "array",
      // On both tabs: a field with no tab would only show under "All fields".
      group: ["en", "es"],
      of: [
        defineArrayMember({
          type: "image",
          // Each entry needs an uploaded photo, not just alt text.
          validation: (rule) => rule.required().assetRequired(),
          // hotspot: the owner can choose which part of the photo stays
          // visible when it's cropped square on the website.
          options: { hotspot: true },
          // Alt text describes each photo for screen readers and search engines.
          fields: [
            defineField({
              name: "altEn",
              title: "Photo description (English)",
              type: "string",
              validation: (rule) => rule.required(),
            }),
            defineField({
              name: "altEs",
              title: "Photo description (Spanish)",
              type: "string",
              validation: (rule) => rule.required(),
            }),
          ],
        }),
      ],
      validation: (rule) => rule.required().min(1).max(4),
    }),
  ],
  // How it's named in the Studio.
  preview: {
    prepare: () => ({ title: "Section heading" }),
  },
});
