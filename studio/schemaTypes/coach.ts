// Coach: one coach, shown in the Marquee on the landing page and on the
// Coaches page (/en/coaches, FLU-127), where a card opens a pop-up with the
// bio and fun fact.
// - The name and photo are the same in both languages, so there are no tabs
// - The photo's description (alt text) is in English and Spanish
// - Classes are checkboxes of the three class names (a fixed list, so the 12
//   coaches don't need re-ticking). The classes themselves are entries in the
//   Class form (class.ts).
// - Bio (required) and fun fact (optional) are in English and Spanish (FLU-126)
// - Head coach: a switch. The head coach shows first everywhere (before the
//   Order numbers) with a "Head coach" label on their card and pop-up, and
//   the chat knows who it is. Only one coach at a time: switching it on
//   while another coach has it gives an error naming them. To change the
//   head coach: switch it off on the old one and publish, then on for the
//   new one and publish. The label's words are in the site's dictionaries
//   (coaches.headCoach), not here.
// Tests: coach.test.ts
import { defineField, defineType } from "sanity";
import type { ValidationContext } from "sanity";

// Turns "drafts.abc" into "abc": a coach's draft and published copy share an
// id apart from the "drafts." in front.
function publishedId(id: string) {
  return id.replace(/^drafts\./, "");
}

// The Head coach switch's check: true if no other coach has it on,
// otherwise the error to show. Only asks Sanity when the switch is on.
export async function onlyOneHeadCoach(
  value: boolean | undefined,
  context: Pick<ValidationContext, "document" | "getClient">,
): Promise<true | string> {
  if (!value || !context.document) return true;
  const id = publishedId(context.document._id);
  const client = context.getClient({ apiVersion: "2025-08-15" });
  // Every other coach with the switch on, draft or published, by name.
  // perspective "raw": since API version 2025-02-19 the client only sees
  // published entries by default, so without it an unpublished draft with
  // the switch on would be missed.
  const others = await client.fetch<string[]>(
    `*[_type == "coach" && headCoach == true && !(_id in [$id, $draftId])].name`,
    { id, draftId: `drafts.${id}` },
    { perspective: "raw" },
  );
  const names = [...new Set(others)];
  if (names.length === 0) return true;
  return `Only one head coach at a time: it's already on for ${names.join(", ")}. Switch it off there and publish, then come back.`;
}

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
      name: "headCoach",
      title: "Head coach",
      description:
        "Switch on for the head coach: they show first, with a Head coach label. Only one coach at a time.",
      type: "boolean",
      initialValue: false,
      validation: (rule) => rule.custom(onlyOneHeadCoach),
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
      description: "1 shows first (after the head coach).",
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
  // How each coach looks in the Studio's list: "Head coach" under the head
  // coach's name, so it's easy to see who has the switch on.
  preview: {
    select: { title: "name", media: "portrait", headCoach: "headCoach" },
    prepare: ({ title, media, headCoach }) => ({
      title,
      media,
      subtitle: headCoach ? "Head coach" : undefined,
    }),
  },
});
