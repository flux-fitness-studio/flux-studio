// pageText: the rich-text editor for whole text pages (Privacy, Policies).
// Only what those pages use is offered, so the website has few cases to show:
// paragraphs, one level of subheading (the page title is its own field),
// bullet lists, bold, and links (web or email).
// Tested in privacyPage.test.ts; policiesPage.test.ts checks it's shared.
import { defineArrayMember, defineField } from "sanity";

export const pageText = defineArrayMember({
  type: "block",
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
            // Required: a link with no address would publish as a broken
            // link. Sanity's links allow only http and https unless told
            // otherwise; contact addresses are email.
            validation: (rule) =>
              rule.required().uri({ scheme: ["http", "https", "mailto"] }),
          }),
        ],
      },
    ],
  },
});
