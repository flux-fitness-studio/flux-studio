// Hero section (FLU-141): the words at the top of the homepage, under the
// class video. There is only one of these; it's the first folder in the
// Studio's sidebar (structure.ts).
// - The small line above the heading, the page's main heading (the only h1,
//   which Google reads), one line about the studio, and the button's words
// - No link field: the button always opens the Fitco schedule
//   (src/lib/site.ts)
// - English and Spanish each have their own tab
// - Until it's published, the website shows the same words from its
//   dictionaries (src/dictionaries), so the homepage never loses its heading
// Tests to write first: heroSection.test.ts
import {
  defineField,
  defineType,
  type StringRule,
  type TextRule,
} from "sanity";

// Longer text pushes Book a class down on phones (under the chat button), or
// doesn't fit on the button. A warning, not an error, so it can still be
// published.
function lengthWarning(max: number, what: string) {
  return (rule: StringRule | TextRule) => [
    rule.required(),
    rule.max(max).warning(`Keep it under about ${max} characters, or ${what}.`),
  ];
}

const titleWarning = lengthWarning(70, "it gets very long on phones");
const bodyWarning = lengthWarning(240, "it pushes Book a class down on phones");
const buttonWarning = lengthWarning(20, "it won't fit on the button");

export const heroSectionType = defineType({
  name: "heroSection",
  title: "Hero (top of the homepage)",
  type: "document",
  // The tabs at the top of the form.
  groups: [
    { name: "en", title: "English", default: true },
    { name: "es", title: "Español" },
  ],
  fields: [
    defineField({
      name: "eyebrowEn",
      title: "Small line",
      description: "The small capitals above the heading.",
      type: "string",
      group: "en",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "titleEn",
      title: "Heading",
      description:
        "The page's main heading. Google reads it, so keep the place name in it.",
      type: "string",
      group: "en",
      validation: titleWarning,
    }),
    defineField({
      name: "bodyEn",
      title: "Line under the heading",
      description: "One or two sentences: what, where, and what you get.",
      type: "text",
      rows: 3,
      group: "en",
      validation: bodyWarning,
    }),
    defineField({
      name: "buttonEn",
      title: "Button",
      description: "It opens the Fitco schedule.",
      type: "string",
      group: "en",
      validation: buttonWarning,
    }),
    defineField({
      name: "eyebrowEs",
      title: "Línea pequeña",
      description: "Las mayúsculas pequeñas sobre el título.",
      type: "string",
      group: "es",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "titleEs",
      title: "Título",
      description:
        "El título principal de la página. Google lo lee: deja el lugar en él.",
      type: "string",
      group: "es",
      validation: titleWarning,
    }),
    defineField({
      name: "bodyEs",
      title: "Línea bajo el título",
      description: "Una o dos frases: qué, dónde y qué obtienes.",
      type: "text",
      rows: 3,
      group: "es",
      validation: bodyWarning,
    }),
    defineField({
      name: "buttonEs",
      title: "Botón",
      description: "Abre el horario de Fitco.",
      type: "string",
      group: "es",
      validation: buttonWarning,
    }),
  ],
  // How it's named in the Studio.
  preview: {
    prepare: () => ({ title: "Hero (top of the homepage)" }),
  },
});
