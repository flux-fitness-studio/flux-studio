// Class: one class (like Bike & Beats). It's shown in two places:
// - the classes slideshow on the landing page (name + photos)
// - its card and its section on the Classes page, /en/classes (FLU-117 mock-up,
//   built in FLU-118)
// It sits in the Classes folder (structure.ts).
// - The name stays in English on both languages and is never translated, so
//   there's one name and no tabs (like the coach form)
// - Text in English and Spanish sits side by side (no tabs), like the alt text
// - Three tabs, one per place it shows: "Landing page slideshow", "Classes
//   page card" and "Classes page section". Name and order are on every tab;
//   category and length are on the card and section tabs (both show them)
// - 1 to 2 slideshow photos; each is its own card in the slideshow. The card
//   photo and section photo are separate from them (FLU-119)
// - Every photo shows cropped, so each has a hotspot, and alt text in both
//   languages
// - The description is the class's paragraph on the Classes page, and the AI
//   assistant answers class questions from it
// - Duration is optional: the owner hasn't confirmed it yet (45 or 50 min)
// Tests: class.test.ts
// The variable is classType, not class, because `class` is a reserved word in
// JavaScript.
import { defineArrayMember, defineField, defineType } from "sanity";

// Alt text describes a photo for screen readers and search engines.
const altFields = [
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
];

// The card photo and the section photo on the Classes page: one photo each,
// with a hotspot and alt text.
function pagePhoto(name: string, title: string, description: string) {
  return defineField({
    name,
    title,
    description,
    type: "image",
    options: { hotspot: true },
    fields: altFields,
    group: name === "cardPhoto" ? "card" : "section",
    // An uploaded photo, not just alt text.
    validation: (rule) => rule.required().assetRequired(),
  });
}

export const classType = defineType({
  name: "class",
  title: "Class",
  type: "document",
  // One tab per place the class shows on the website.
  groups: [
    { name: "slideshow", title: "Landing page: slideshow", default: true },
    { name: "card", title: "Classes page: card" },
    { name: "section", title: "Classes page: section" },
  ],
  fields: [
    defineField({
      name: "name",
      title: "Name",
      // Renaming a class takes 3 steps (a developer's job):
      // 1. change the name in this Class entry,
      // 2. change it in classNames in coach.ts (the coach checkboxes),
      // 3. update every saved coach that has the old name ticked: they keep
      //    storing the old name until changed.
      description:
        "Stays in English on the Spanish site too. Don't rename a class here: the coaches' class checkboxes use this exact name. Ask Kanami.",
      type: "string",
      group: ["slideshow", "card", "section"],
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "photos",
      title: "Slideshow photos",
      description:
        "1 or 2 photos for the landing page's classes slideshow, shown square. Each one is its own card in the slideshow. To choose what stays in the square: open a photo, click the crop icon, drag the circle over what matters, and check the Square preview.",
      type: "array",
      group: "slideshow",
      of: [
        defineArrayMember({
          type: "image",
          // Each entry needs an uploaded photo, not just alt text.
          validation: (rule) => rule.required().assetRequired(),
          // hotspot: the owner can choose which part of the photo stays
          // visible when it's cropped square on the website.
          options: { hotspot: true },
          fields: altFields,
        }),
      ],
      validation: (rule) => rule.required().min(1).max(2),
    }),
    defineField({
      name: "categoryEn",
      title: "Category (English)",
      description:
        'The kind of class, like "Indoor cycling". Shown on the card and above the class\'s section.',
      type: "string",
      group: ["card", "section"],
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "categoryEs",
      title: "Category (Spanish)",
      description: 'Like "Ciclismo indoor".',
      type: "string",
      group: ["card", "section"],
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "durationMinutes",
      title: "Length (minutes)",
      description:
        'Shown next to the category, like "Indoor cycling · 50 min". Leave it empty to show no length.',
      type: "number",
      group: ["card", "section"],
      // Optional, but a whole number of minutes when it's filled in.
      validation: (rule) => rule.integer().min(1),
    }),
    defineField({
      name: "cardTextEn",
      title: "Card text (English)",
      description: "One sentence, shown when the card opens.",
      type: "text",
      rows: 2,
      group: "card",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "cardTextEs",
      title: "Card text (Spanish)",
      description: "Una frase, que se ve cuando se abre la tarjeta.",
      type: "text",
      rows: 2,
      group: "card",
      validation: (rule) => rule.required(),
    }),
    pagePhoto(
      "cardPhoto",
      "Card photo",
      "The card's photo. To choose what stays in frame: click the crop icon and drag the circle over what matters.",
    ),
    defineField({
      name: "descriptionEn",
      title: "Description (English)",
      description:
        "What the class is like, in a few sentences: the paragraph in the class's section. The AI assistant also answers questions from it.",
      type: "text",
      rows: 5,
      group: "section",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "descriptionEs",
      title: "Description (Spanish)",
      description:
        "Cómo es la clase, en unas frases: el párrafo de su sección. The AI assistant also answers questions in Spanish from it.",
      type: "text",
      rows: 5,
      group: "section",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "whoForEn",
      title: "Who it's for (English)",
      description:
        'A few sentences under "Who it\'s for", like "First-time riders to regular spinners…".',
      type: "text",
      rows: 3,
      group: "section",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "whoForEs",
      title: "Who it's for (Spanish)",
      description: "Unas frases sobre para quién es la clase.",
      type: "text",
      rows: 3,
      group: "section",
      validation: (rule) => rule.required(),
    }),
    pagePhoto(
      "sectionPhoto",
      "Section photo",
      "The big photo in the class's section. To choose what stays in frame: click the crop icon and drag the circle over what matters.",
    ),
    defineField({
      name: "order",
      title: "Order",
      description: "1 shows first, in the slideshow and on the Classes page.",
      type: "number",
      group: ["slideshow", "card", "section"],
      validation: (rule) => rule.required().integer(),
    }),
  ],
  // How each class looks in the Studio's list.
  preview: {
    select: { title: "name", media: "photos.0" },
  },
});
