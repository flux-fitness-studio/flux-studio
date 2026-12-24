// Privacy page: the privacy notice at /en/privacy and /es/privacy. There is
// only one of these; it sits in the Privacy folder (structure.ts).
// - English and Spanish each have their own tab
// - The text is rich text (pageText.ts), because the notice has subheadings,
//   bullet lists, bold labels and an email address.
// - "Last updated" is a date, the same in both languages, on both tabs.
// Tests to write first: privacyPage.test.ts
import { defineField, defineType } from "sanity";
import { pageText } from "./pageText";

export const privacyPageType = defineType({
  name: "privacyPage",
  title: "Privacy page",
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
        "The whole notice. Use Subheading for each section's title (Who we are, What we collect…).",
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
        "El aviso completo. Usa Subheading para el título de cada sección (Quiénes somos, Qué datos recabamos…).",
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
        "The date this version was published. Change it whenever the notice changes.",
      type: "date",
      // On both tabs: a field with no tab would only show under "All fields".
      group: ["en", "es"],
      validation: (rule) => rule.required(),
    }),
  ],
  // How it's named in the Studio.
  preview: {
    prepare: () => ({ title: "Privacy notice" }),
  },
});
