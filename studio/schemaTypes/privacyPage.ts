// Privacy page: the privacy notice at /en/privacy and /es/privacy. There is
// only one of these; it sits in the Privacy folder (structure.ts).
// - English and Spanish each have their own tab
// - The text is rich text, because the notice has subheadings, bullet lists,
//   bold labels and an email address. Only those are offered, so the website
//   has few cases to show.
// - "Last updated" is a date, the same in both languages, on both tabs.
// Tests to write first: privacyPage.test.ts
import { defineArrayMember, defineField, defineType } from "sanity";

// The rich-text editor for the notice, the same in both languages.
const noticeText = defineArrayMember({
  type: "block",
  // Paragraphs and one level of subheading. The page title is its own field.
  styles: [
    { title: "Normal", value: "normal" },
    { title: "Subheading", value: "h2" },
  ],
  lists: [{ title: "Bullet", value: "bullet" }],
  marks: {
    decorators: [{ title: "Bold", value: "strong" }],
    annotations: [
      {
        name: "link",
        title: "Link",
        type: "object",
        fields: [
          defineField({
            name: "href",
            title: "Link to",
            description:
              "A web address (https://…) or an email address (mailto:team@fluxstudio.fit).",
            type: "url",
            // Sanity's links allow only http and https unless told otherwise;
            // the privacy contact is an email address.
            validation: (rule) =>
              rule.uri({ scheme: ["http", "https", "mailto"] }),
          }),
        ],
      },
    ],
  },
});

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
      of: [noticeText],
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
      name: "bodyEs",
      title: "Texto",
      description:
        "El aviso completo. Usa Subheading para el título de cada sección (Quiénes somos, Qué datos recabamos…).",
      type: "array",
      of: [noticeText],
      group: "es",
      validation: (rule) => rule.required(),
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
