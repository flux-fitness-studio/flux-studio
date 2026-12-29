// Coach: one coach, shown in the Marquee on the landing page and on the
// Coaches page (/en/coaches, FLU-127), where a card opens a pop-up with the
// bio and fun fact.
// - The name and photo are the same in both languages, so there are no tabs
// - The photo's description (alt text) is in English and Spanish
// - Classes are checkboxes of the three class names (a fixed list, so the 12
//   coaches don't need re-ticking). The classes themselves are entries in the
//   Class form (class.ts).
// - Bio (required) and fun fact (optional) are in English and Spanish (FLU-126)
// Tests: coach.test.ts
import { defineField, defineType } from "sanity";

// Must match the names in the Class entries in the Studio exactly.
// Each saved coach stores the ticked names as text, so renaming a class also
// means updating every saved coach that has the old name (steps in class.ts).
const classNames = ["Bike & Beats", "Strength & Tempo", "Sculpt & Pulse"];

export const coachType = defineType({
  name: "coach",
  title: "Coach",
  type: "document",
  fields: [
    defineField({
      name: "name",
      title: "Name",
      type: "string",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "portrait",
      title: "Photo",
      description:
        "Shown as a circle on the landing page and as a tall 4:5 photo on the Coaches page. To choose what stays in view: click the crop icon, drag the circle over the face, and check the Square and Portrait previews.",
      type: "image",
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
      // Needs an uploaded photo, not just alt text.
      validation: (rule) => rule.required().assetRequired(),
    }),
    defineField({
      name: "classes",
      title: "Classes",
      description: "Tick every class this coach teaches.",
      type: "array",
      of: [{ type: "string" }],
      // A fixed list turns the array into checkboxes.
      options: {
        list: classNames.map((name) => ({ title: name, value: name })),
      },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "order",
      title: "Order",
      description: "1 shows first.",
      type: "number",
      validation: (rule) => rule.required().integer(),
    }),
    // Shown in the coach's pop-up on the Coaches page.
    defineField({
      name: "bioEn",
      title: "Bio (English)",
      description: "2–3 sentences about the coach.",
      type: "text",
      rows: 4,
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "bioEs",
      title: "Bio (Spanish)",
      description: "2–3 frases sobre el coach.",
      type: "text",
      rows: 4,
      validation: (rule) => rule.required(),
    }),
    // Optional: one line under the bio. Leave empty to show no fun fact.
    defineField({
      name: "funFactEn",
      title: "Fun fact (English, optional)",
      description: "One line, shown under the bio.",
      type: "string",
    }),
    defineField({
      name: "funFactEs",
      title: "Fun fact (Spanish, optional)",
      description: "Una línea, debajo de la bio.",
      type: "string",
    }),
  ],
  // How each coach looks in the Studio's list.
  preview: {
    select: { title: "name", media: "portrait" },
  },
});
