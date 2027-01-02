// Hero section (FLU-141): the words at the top of the homepage, under the
// class video. There is only one of these; it's the first folder in the
// Studio's sidebar (structure.ts).
// - The hook (the page's main heading, the only h1: short and big) and the
//   button's words. The search words are in the Google title, which stays
//   in the website's dictionaries.
// - No link field: the button always opens the Fitco schedule
//   (src/lib/site.ts)
// - English and Spanish each have their own tab
// - Until it's published, the website shows the same words from its
//   dictionaries (src/dictionaries), so the homepage never loses its heading
// Tests to write first: heroSection.test.ts
import { defineField, defineType, type StringRule } from "sanity";

// A longer hook takes more than two lines on phones, or the words don't fit
// on the button. A warning, not an error, so it can still be
// published.
function lengthWarning(max: number, what: string) {
  return (rule: StringRule) => [
    rule.required(),
    rule.max(max).warning(`Keep it under about ${max} characters, or ${what}.`),
  ];
}

const titleWarning = lengthWarning(
  40,
  "it takes more than two lines on phones",
);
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
      name: "titleEn",
      title: "Hook",
      description:
        "The big heading under the video. Short: one or two lines on a phone.",
      type: "string",
      group: "en",
      validation: titleWarning,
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
      name: "titleEs",
      title: "Frase principal",
      description:
        "El título grande bajo el video. Corto: una o dos líneas en un teléfono.",
      type: "string",
      group: "es",
      validation: titleWarning,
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
