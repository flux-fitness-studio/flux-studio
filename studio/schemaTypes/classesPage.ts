// Classes page: the page title (h1) and intro at the top of /en/classes and
// /es/classes (FLU-117 mock-up, built in FLU-118). There is only one of these;
// it sits in the Classes folder (structure.ts). Each class's card and section
// come from the Class entries.
// - English and Spanish each have their own tab, like the Privacy page
// - The intro is a short paragraph, so a plain text box, not rich text
// Tests: classesPage.test.ts
import { defineField, defineType } from "sanity";

export const classesPageType = defineType({
  name: "classesPage",
  title: "Classes page: title and intro",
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
      description:
        'The big heading, like "Fitness classes in Puerto Escondido".',
      type: "string",
      group: "en",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "introEn",
      title: "Intro",
      description:
        "The short paragraph under the title. Each class's card and section are under The 3 classes.",
      type: "text",
      rows: 4,
      group: "en",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "titleEs",
      title: "Título",
      description:
        'El título grande, como "Clases de fitness en Puerto Escondido".',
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
    prepare: () => ({ title: "Classes page: title and intro" }),
  },
});
