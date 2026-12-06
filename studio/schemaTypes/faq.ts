// FAQ: one question and its answer, in both languages, shown in the FAQ
// section of the landing page.
// - English and Spanish each have their own tab
// - The order is shared, so it's entered once
// - Answers are plain text (one paragraph), not rich text
// Tests to write first: faq.test.ts
import { defineField, defineType } from "sanity";

export const faqType = defineType({
  name: "faq",
  title: "FAQ",
  type: "document",
  // The tabs at the top of the form.
  groups: [
    { name: "en", title: "English", default: true },
    { name: "es", title: "Español" },
    { name: "shared", title: "Shared" },
  ],
  fields: [
    defineField({
      name: "questionEn",
      title: "Question",
      type: "string",
      group: "en",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "answerEn",
      title: "Answer",
      type: "text",
      rows: 4,
      group: "en",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "questionEs",
      title: "Pregunta",
      type: "string",
      group: "es",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "answerEs",
      title: "Respuesta",
      type: "text",
      rows: 4,
      group: "es",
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
  // How each question looks in the Studio's list.
  preview: {
    select: { title: "questionEn", subtitle: "questionEs" },
  },
});
