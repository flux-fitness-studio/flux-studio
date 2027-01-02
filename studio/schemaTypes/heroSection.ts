// Hero section (FLU-141): the words at the top of the homepage. There is only
// one of these; it's the first folder in the Studio's sidebar (structure.ts).
// - The motto on the video (two lines), the hook line under it (big), the
//   page's main heading (the only h1, the keyword heading Google reads), the
//   paragraph, and the two buttons' words
// - No link fields: the buttons always open the Fitco schedule and packages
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

// Longer words take more lines on phones, or don't fit the buttons. A
// warning, not an error, so it can still be published.
function lengthWarning(max: number, what: string) {
  return (rule: StringRule | TextRule) => [
    rule.required(),
    rule.max(max).warning(`Keep it under about ${max} characters, or ${what}.`),
  ];
}

const warnings = {
  motto: lengthWarning(20, "it won't fit on one line on phones"),
  hook: lengthWarning(40, "it takes more than two lines on phones"),
  title: lengthWarning(70, "it gets very long on phones"),
  body: lengthWarning(240, "it gets very long on phones"),
  button: lengthWarning(20, "it won't fit on the button"),
};

// One language's fields, in the order they show on the page.
type Words = {
  motto1: [string, string];
  motto2: [string, string];
  hook: [string, string];
  title: [string, string];
  body: [string, string];
  book: [string, string];
  prices: [string, string];
};

function fieldsFor(lang: "En" | "Es", words: Words) {
  const group = lang === "En" ? "en" : "es";
  const field = (
    name: keyof Words,
    validation: (rule: StringRule | TextRule) => unknown,
    type: "string" | "text" = "string",
  ) =>
    defineField({
      name: `${name}${lang}`,
      title: words[name][0],
      description: words[name][1],
      type,
      ...(type === "text" ? { rows: 3 } : {}),
      group,
      validation: validation as never,
    });
  return [
    field("motto1", warnings.motto),
    field("motto2", warnings.motto),
    field("hook", warnings.hook),
    field("title", warnings.title),
    field("body", warnings.body, "text"),
    field("book", warnings.button),
    field("prices", warnings.button),
  ];
}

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
    ...fieldsFor("En", {
      motto1: [
        "Motto, line 1",
        "On the video, in white. Spanish on every page.",
      ],
      motto2: ["Motto, line 2", "On the video, in sand."],
      hook: [
        "Hook",
        "The big line under the video. Short: one or two lines on a phone.",
      ],
      title: [
        "Heading",
        "The page's main heading, under the hook. Google reads it, so keep the place name in it.",
      ],
      body: ["Paragraph", "Two or three lines: what, where, and what you get."],
      book: ["Button 1", "It opens the Fitco schedule."],
      prices: ["Button 2", "It opens the Fitco packages and prices."],
    }),
    ...fieldsFor("Es", {
      motto1: ["Lema, línea 1", "Sobre el video, en blanco."],
      motto2: ["Lema, línea 2", "Sobre el video, en arena."],
      hook: [
        "Frase principal",
        "La línea grande bajo el video. Corta: una o dos líneas en un teléfono.",
      ],
      title: [
        "Título",
        "El título principal de la página, bajo la frase. Google lo lee: deja el lugar en él.",
      ],
      body: ["Párrafo", "Dos o tres líneas: qué, dónde y qué obtienes."],
      book: ["Botón 1", "Abre el horario de Fitco."],
      prices: ["Botón 2", "Abre los paquetes y precios de Fitco."],
    }),
  ],
  // How it's named in the Studio.
  preview: {
    prepare: () => ({ title: "Hero (top of the homepage)" }),
  },
});
