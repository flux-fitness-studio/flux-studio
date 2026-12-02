// Class: one kind of fitness class (like Indoor Cycling), in both languages.
// - English and Spanish each have their own tab
// - The photo and the order are shared, so they're entered once
// Tests to write first: class.test.ts
// The variable is classType, not class, because `class` is a reserved word in JavaScript.
import { defineField, defineType } from "sanity";

export const classType = defineType({
  name: "class",
  title: "Class",
  type: "document",
  // The tabs at the top of the form.
  groups: [
    { name: "en", title: "English", default: true },
    { name: "es", title: "Español" },
    { name: "shared", title: "Shared" },
  ],
  fields: [
    defineField({
      name: "nameEn",
      title: "Name",
      type: "string",
      group: "en",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "descriptionEn",
      title: "Description",
      type: "text",
      rows: 3,
      group: "en",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "nameEs",
      title: "Nombre",
      type: "string",
      group: "es",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "descriptionEs",
      title: "Descripción",
      type: "text",
      rows: 3,
      group: "es",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "image",
      title: "Photo",
      type: "image",
      group: "shared",
      // hotspot: the owner can choose which part of the photo stays visible when it's cropped.
      options: { hotspot: true },
      // Alt text describes the photo for screen readers and search engines.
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
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "order",
      title: "Order",
      description: "1 shows first.",
      type: "number",
      group: "shared",
      validation: (rule) => rule.required().integer(),
    }),
  ],
  // How each class looks in the Studio's list.
  preview: {
    select: { title: "nameEn", subtitle: "nameEs", media: "image" },
  },
});
