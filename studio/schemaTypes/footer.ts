// Footer: the short description of the studio next to the logo, at the bottom
// of every page (FLU-79). There is only one of these; it sits in the Footer
// folder (structure.ts).
// - English and Spanish side by side, like the class descriptions (no tabs)
// - The links, Instagram and the © line stay in the code (Footer.tsx)
// Tests to write first: footer.test.ts
import { defineField, defineType } from "sanity";

export const footerType = defineType({
  name: "footer",
  title: "Footer",
  type: "document",
  fields: [
    defineField({
      name: "descriptionEn",
      title: "Description (English)",
      description:
        "Shown next to the logo at the bottom of every page. Keep it to one or two sentences.",
      type: "text",
      rows: 3,
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "descriptionEs",
      title: "Description (Spanish)",
      description:
        "Se muestra junto al logo al final de cada página. Keep it to one or two sentences.",
      type: "text",
      rows: 3,
      validation: (rule) => rule.required(),
    }),
  ],
  // How it's named in the Studio.
  preview: {
    prepare: () => ({ title: "Footer description" }),
  },
});
