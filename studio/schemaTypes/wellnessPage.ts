// Wellness page: everything on /en/wellness and /es/wellness, the page for
// Feral Flow Holistic, the owner's wellness business inside Flux (fields in
// FLU-129, page in FLU-130, mock-up linked there). There is only one of these;
// it sits in the Wellness folder (structure.ts).
// - One tab per part of the page, top to bottom, like the class form; English
//   and Spanish sit side by side in each
// - Each treatment is one entry in the Treatments list: heading, paragraph and
//   photo. A treatment run by someone else (Nutrition, by Synergy Nutrition)
//   adds a partner, so its buttons go to the partner, not to Feral Flow
// - No prices or durations: those stay on Fresha, where people book
// - Fluxbot answers basic Feral Flow questions from this page (FLU-131)
// Tests: wellnessPage.test.ts
import {
  defineArrayMember,
  defineField,
  defineType,
  type StringRule,
  type TextRule,
} from "sanity";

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

// A WhatsApp number written the international way: + and the country code,
// then digits and spaces only, ending in a digit (a trailing space would break
// the link). Same rule as the studio's phone in studioDetails.ts.
export const whatsappPattern = /^\+\d[\d ]*\d$/;

// Only web addresses that start with https://.
const httpsOnly = { scheme: ["https"] };

// Text that isn't empty or only spaces.
const isFilled = (text: unknown) =>
  typeof text === "string" && text.trim() !== "";

// A partner's quote is optional, but in both languages or neither: with only
// one, the other language's page would silently show no quote.
function quoteNeedsBoth(other: "quoteEn" | "quoteEs", message: string) {
  return (rule: TextRule) =>
    rule.custom((value, context) => {
      const partner = context.parent as Record<string, unknown> | undefined;
      return isFilled(value) || !isFilled(partner?.[other]) ? true : message;
    });
}

// Google cuts off longer page titles and descriptions with "…". A warning,
// not an error, so the page can still be published.
function googleLength(max: number) {
  return (rule: StringRule | TextRule) => [
    rule.required(),
    rule
      .max(max)
      .warning(
        `Google shows about ${max} characters; the rest is cut off with "…".`,
      ),
  ];
}

// Someone else's treatment shown on the page, like Synergy Nutrition.
const partnerField = defineField({
  name: "partner",
  title: "Partner (their buttons)",
  description:
    "Only for a treatment run by someone else, like Synergy Nutrition. Its buttons then go to the partner's WhatsApp and Instagram (below) instead of Fresha. Leave it empty for Feral Flow's own treatments.",
  type: "object",
  // Open, so the owner sees where the partner's buttons go.
  options: { collapsible: true, collapsed: false },
  fields: [
    defineField({
      name: "name",
      title: "Name",
      description:
        'Like "Synergy Nutrition". Not translated. It names the partner here in the Studio; the page shows the small label below instead. (The words "WhatsApp Synergy" and "Instagram" are set in the website itself.)',
      type: "string",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "labelEn",
      title: "Small label (English)",
      description:
        'The small line above the heading, like "Synergy Nutrition at Feral Flow".',
      type: "string",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "labelEs",
      title: "Small label (Spanish)",
      description: 'Like "Synergy Nutrition en Feral Flow".',
      type: "string",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "quoteEn",
      title: "Their quote (English)",
      description:
        "Optional. Shown in italics under the paragraph. If you add one, add the Spanish one too.",
      type: "text",
      rows: 4,
      validation: quoteNeedsBoth(
        "quoteEs",
        "Add the English quote too, or remove the Spanish one.",
      ),
    }),
    defineField({
      name: "quoteEs",
      title: "Their quote (Spanish)",
      type: "text",
      rows: 4,
      validation: quoteNeedsBoth(
        "quoteEn",
        "Add the Spanish quote too, or remove the English one.",
      ),
    }),
    defineField({
      name: "credit",
      title: "Name and credentials",
      description:
        'Under the quote, like "Shawna Barker, BSc., R.H.N.". Not translated.',
      type: "string",
    }),
    defineField({
      name: "whatsapp",
      title: "WhatsApp",
      description:
        'Where the "WhatsApp Synergy" button goes. Just the number, written the international way, like +1 778 223 5701.',
      type: "string",
      validation: (rule) =>
        rule
          .required()
          .regex(whatsappPattern, { name: "+ and the country code" }),
    }),
    defineField({
      name: "instagramUrl",
      title: "Instagram",
      description:
        'Where the "Instagram" button goes. The full address, like https://www.instagram.com/synergy_nutrition. Optional: leave it empty and the button disappears.',
      type: "url",
      validation: (rule) => rule.uri(httpsOnly),
    }),
  ],
});

export const wellnessPageType = defineType({
  name: "wellnessPage",
  title: "Wellness page",
  type: "document",
  // The tabs at the top of the form, in page order.
  groups: [
    { name: "top", title: "Top of the page", default: true },
    { name: "strip", title: "Feral Flow strip" },
    { name: "treatments", title: "Treatments" },
    { name: "closing", title: "Closing and buttons" },
    { name: "google", title: "Google search" },
  ],
  fields: [
    // Top of the page
    defineField({
      name: "titleEn",
      title: "Heading (English)",
      description:
        'The big heading, like "Holistic Beauty & Wellness in Puerto Escondido".',
      type: "string",
      group: "top",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "titleEs",
      title: "Heading (Spanish)",
      type: "string",
      group: "top",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "introEn",
      title: "Intro (English)",
      description: "The short paragraph under the heading.",
      type: "text",
      rows: 4,
      group: "top",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "introEs",
      title: "Intro (Spanish)",
      type: "text",
      rows: 4,
      group: "top",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "heroPhoto",
      title: "Photo",
      description:
        "The big photo next to the heading, shown tall (4:5) with a rounded top. To choose what stays in view: click the crop icon, drag the circle over what matters, and check the Portrait preview.",
      type: "image",
      group: "top",
      // hotspot: the owner can choose which part of the photo stays visible
      // when it's cropped.
      options: { hotspot: true },
      fields: altFields,
      // Needs an uploaded photo, not just alt text.
      validation: (rule) => rule.required().assetRequired(),
    }),

    // Feral Flow strip (the logo itself is in the website's code)
    defineField({
      name: "quoteEn",
      title: "Quote (English)",
      description:
        "One sentence, shown large in italics under the Feral Flow logo.",
      type: "text",
      rows: 2,
      group: "strip",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "quoteEs",
      title: "Quote (Spanish)",
      type: "text",
      rows: 2,
      group: "strip",
      validation: (rule) => rule.required(),
    }),

    // Treatments
    defineField({
      name: "sections",
      title: "Treatments",
      description:
        "One entry per treatment, in page order (drag to reorder). The photo and text swap sides each time.",
      type: "array",
      group: "treatments",
      of: [
        defineArrayMember({
          name: "treatment",
          title: "Treatment",
          type: "object",
          fields: [
            defineField({
              name: "titleEn",
              title: "Heading (English)",
              description: 'Like "Holistic Facials".',
              type: "string",
              validation: (rule) => rule.required(),
            }),
            defineField({
              name: "titleEs",
              title: "Heading (Spanish)",
              type: "string",
              validation: (rule) => rule.required(),
            }),
            defineField({
              name: "textEn",
              title: "Paragraph (English)",
              type: "text",
              rows: 4,
              validation: (rule) => rule.required(),
            }),
            defineField({
              name: "textEs",
              title: "Paragraph (Spanish)",
              type: "text",
              rows: 4,
              validation: (rule) => rule.required(),
            }),
            defineField({
              name: "photo",
              title: "Photo",
              description:
                "Shown tall (4:5) with a rounded top. To choose what stays in view: click the crop icon, drag the circle over what matters, and check the Portrait preview.",
              type: "image",
              options: { hotspot: true },
              fields: altFields,
              validation: (rule) => rule.required().assetRequired(),
            }),
            partnerField,
          ],
          // How each treatment is named in the list.
          preview: {
            select: {
              title: "titleEn",
              partner: "partner.name",
              media: "photo",
            },
            prepare: ({ title, partner, media }) => ({
              title,
              subtitle: partner ? `With ${partner}` : undefined,
              media,
            }),
          },
        }),
      ],
      validation: (rule) => rule.required().min(1),
    }),

    // Closing and links
    defineField({
      name: "closingTitleEn",
      title: "Closing heading (English)",
      description:
        'The heading at the bottom, like "Take time to come back to yourself".',
      type: "string",
      group: "closing",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "closingTitleEs",
      title: "Closing heading (Spanish)",
      type: "string",
      group: "closing",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "closingTextEn",
      title: "Closing line (English)",
      description: "One line under the closing heading.",
      type: "string",
      group: "closing",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "closingTextEs",
      title: "Closing line (Spanish)",
      type: "string",
      group: "closing",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "freshaUrl",
      title: "Fresha booking link",
      description:
        'Where every "Book a treatment" button goes. Copy it from Fresha\'s share button.',
      type: "url",
      group: "closing",
      validation: (rule) => rule.required().uri(httpsOnly),
    }),
    defineField({
      name: "whatsapp",
      title: "Feral Flow WhatsApp",
      description:
        'Where every "WhatsApp Feral Flow" button goes. Just the number, written the international way, like +52 954 182 2405.',
      type: "string",
      group: "closing",
      validation: (rule) =>
        rule
          .required()
          .regex(whatsappPattern, { name: "+ and the country code" }),
    }),
    defineField({
      name: "instagramUrl",
      title: "Feral Flow Instagram",
      description:
        "Optional. The full address, like https://www.instagram.com/feralflow.holistic.",
      type: "url",
      group: "closing",
      // No button on the page uses it, so it's hidden from the form. Hidden,
      // not deleted: the value already saved stays in Sanity.
      hidden: true,
      validation: (rule) => rule.uri(httpsOnly),
    }),

    // Google search
    defineField({
      name: "seoTitleEn",
      title: "Page title (English)",
      description:
        "The title in Google results and the browser tab. Keep it under about 60 characters.",
      type: "string",
      group: "google",
      validation: googleLength(60),
    }),
    defineField({
      name: "seoTitleEs",
      title: "Page title (Spanish)",
      type: "string",
      group: "google",
      validation: googleLength(60),
    }),
    defineField({
      name: "seoDescriptionEn",
      title: "Description (English)",
      description:
        "The line under the title in Google results. Keep it under about 160 characters.",
      type: "text",
      rows: 3,
      group: "google",
      validation: googleLength(160),
    }),
    defineField({
      name: "seoDescriptionEs",
      title: "Description (Spanish)",
      type: "text",
      rows: 3,
      group: "google",
      validation: googleLength(160),
    }),
  ],
  // How it's named in the Studio.
  preview: {
    prepare: () => ({ title: "Wellness page" }),
  },
});
