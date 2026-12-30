// Studio details: the phone, address and opening hours shown in Visit us (the
// About section) and given to search engines (src/lib/seo.ts). There is only
// one of these; it sits in the About folder (structure.ts).
// - One language: the website writes the hours the usual way for each
//   language (src/lib/hours.ts), so the owner types them once
// - 24-hour times (06:30), the format search engines read
// - The name, map pin, Google Maps link and Instagram stay in the code
//   (src/lib/site.ts): they almost never change
// - The website can't change Google Maps, so every field reminds the owner to
//   change it there too (Google trusts details that match everywhere)
// Tests to write first: studioDetails.test.ts
import { defineArrayMember, defineField, defineType } from "sanity";

const googleReminder =
  "If you change this, change it on Google Maps too (your Google Business Profile).";

const days = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

// 00:00 to 23:59, always two digits for the hour.
const time = /^([01]\d|2[0-3]):[0-5]\d$/;

// A 24-hour time field: opens or closes.
function timeField(name: string, title: string) {
  return defineField({
    name,
    title,
    description: "24-hour time, like 06:30 or 17:00.",
    type: "string",
    validation: (rule) =>
      rule.required().regex(time, { name: "24-hour time, like 06:30" }),
  });
}

export const studioDetailsType = defineType({
  name: "studioDetails",
  title: "Studio details",
  type: "document",
  fields: [
    defineField({
      name: "phone",
      title: "Phone",
      description: `Written the international way, like +52 954 127 3792. It's also the WhatsApp number. ${googleReminder}`,
      type: "string",
      // + and the country code, then digits and spaces only, ending in a
      // digit (a trailing space would break the call and WhatsApp links).
      validation: (rule) =>
        rule
          .required()
          .regex(/^\+\d[\d ]*\d$/, { name: "+ and the country code" }),
    }),
    defineField({
      name: "address",
      title: "Address",
      description: googleReminder,
      type: "object",
      fields: [
        defineField({
          name: "street",
          title: "Street and neighborhood",
          type: "string",
          validation: (rule) => rule.required(),
        }),
        defineField({
          name: "city",
          title: "City",
          type: "string",
          validation: (rule) => rule.required(),
        }),
        defineField({
          name: "region",
          title: "State",
          type: "string",
          validation: (rule) => rule.required(),
        }),
        defineField({
          name: "postalCode",
          title: "Postal code",
          type: "string",
          validation: (rule) =>
            rule.required().regex(/^\d{5}$/, { name: "5 digits" }),
        }),
      ],
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "hours",
      title: "Opening hours",
      description: `One row per set of days with the same times. ${googleReminder}`,
      type: "array",
      of: [
        defineArrayMember({
          type: "object",
          name: "hoursRow",
          title: "Days and times",
          fields: [
            defineField({
              name: "days",
              title: "Days",
              type: "array",
              of: [{ type: "string" }],
              // A fixed list turns the array into checkboxes.
              options: {
                list: days.map((day) => ({ title: day, value: day })),
              },
              validation: (rule) => rule.required().min(1),
            }),
            timeField("opens", "Opens"),
            timeField("closes", "Closes"),
          ],
          // How each row looks in the list: "Saturday, Sunday" / "08:30–12:30".
          preview: {
            select: { days: "days", opens: "opens", closes: "closes" },
            prepare: ({ days, opens, closes }) => ({
              title: (days ?? []).join(", "),
              subtitle: `${opens}–${closes}`,
            }),
          },
        }),
      ],
      validation: (rule) => rule.required().min(1),
    }),
  ],
  // How it's named in the Studio.
  preview: {
    prepare: () => ({ title: "Phone, address and hours" }),
  },
});
