// Class: one class (like Bike & Beats), shown as cards in the classes
// slideshow on the landing page. It sits in the Classes folder (structure.ts).
// - The name stays in English on both languages and is never translated, so
//   there's one name and no tabs (like the coach form)
// - 1 to 2 photos; each photo is its own card in the slideshow. The photos
//   show square on the website, so each one has a hotspot
// - Each photo's description (alt text) is in English and Spanish
// - A description in English and Spanish, side by side like the alt text (no
//   tabs). The AI assistant answers class questions from it; the website
//   doesn't show it yet, so the cards still have no description or button
//   (decided 12-02). The classes query (src/lib/sanity/classes.ts) asks for
//   its own fields only, so it ignores these.
// Tests to write first: class.test.ts
// The variable is classType, not class, because `class` is a reserved word in
// JavaScript.
import { defineArrayMember, defineField, defineType } from "sanity";

export const classType = defineType({
  name: "class",
  title: "Class",
  type: "document",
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
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "photos",
      title: "Photos",
      description:
        "1 or 2 photos, shown square on the website. Each one is its own card in the slideshow. To choose what stays in the square: open a photo, click the crop icon, drag the circle over what matters, and check the Square preview.",
      type: "array",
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
      validation: (rule) => rule.required().min(1).max(2),
    }),
    defineField({
      name: "descriptionEn",
      title: "Description (English)",
      description:
        "What the class is like, in a few sentences. Used by the AI assistant to answer questions; not shown on the website yet.",
      type: "text",
      rows: 5,
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "descriptionEs",
      title: "Description (Spanish)",
      description:
        "Cómo es la clase, en unas frases. The AI assistant uses it for questions in Spanish; not shown on the website yet.",
      type: "text",
      rows: 5,
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "order",
      title: "Order",
      description: "1 shows first.",
      type: "number",
      validation: (rule) => rule.required().integer(),
    }),
  ],
  // How each class looks in the Studio's list.
  preview: {
    select: { title: "name", media: "photos.0" },
  },
});
