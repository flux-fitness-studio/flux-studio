// Weekly schedule (FLU-145): Flux's fixed class timetable, one row per class
// at one time on one day. There is only one of these; it's in the Schedule
// folder of the Studio's sidebar (structure.ts).
// - The /schedule page (FLU-142) shows it, so the page always has something
//   even when Fitco doesn't answer. Bookings and spots stay in Fitco.
// - Days are stored as numbers like JavaScript's Date#getDay() (0 = Sunday),
//   but the owner picks them by name, Monday first
// - 24-hour studio times (07:00), like the Studio details hours
// - The focus (like "Upper Body") is optional, in English and Spanish. No
//   tabs: they only work on a form's own fields, and this form's one field is
//   the list, so each row shows both focus boxes, labelled by language
// - Fill it once with the seed file (studio/seed/weeklySchedule.ndjson,
//   docs/SANITY.md)
// Tests to write first: weeklySchedule.test.ts
import {
  defineArrayMember,
  defineField,
  defineType,
  type NumberRule,
} from "sanity";

// Monday first, the way the studio's week reads; values like Date#getDay().
const days = [
  { title: "Monday", value: 1 },
  { title: "Tuesday", value: 2 },
  { title: "Wednesday", value: 3 },
  { title: "Thursday", value: 4 },
  { title: "Friday", value: 5 },
  { title: "Saturday", value: 6 },
  { title: "Sunday", value: 0 },
];

// The 3 classes. The names are the brand's, the same in both languages.
const kinds = [
  { title: "Bike & Beats", value: "bike" },
  { title: "Strength & Tempo", value: "strength" },
  { title: "Sculpt & Pulse", value: "sculpt" },
];

// 00:00 to 23:59, always two digits for the hour (so times sort as text).
const time = /^([01]\d|2[0-3]):[0-5]\d$/;

const titleOf = (list: { title: string; value: unknown }[], value: unknown) =>
  list.find((item) => item.value === value)?.title ?? "";

// The optional focus of a class, in one language.
function focusField(lang: "En" | "Es") {
  const en = lang === "En";
  return defineField({
    name: `focus${lang}`,
    title: en ? "Focus, English (optional)" : "Enfoque, español (opcional)",
    description: en
      ? 'Like "Upper Body". Leave empty if the class has none.'
      : 'Como "Tren superior". Déjalo vacío si la clase no tiene.',
    type: "string",
    validation: (rule) =>
      rule.max(30).warning("Keep it under about 30 characters."),
  });
}

export const weeklyScheduleType = defineType({
  name: "weeklySchedule",
  title: "Weekly schedule",
  type: "document",
  fields: [
    defineField({
      name: "classes",
      title: "Classes",
      description:
        "One row per class at one time on one day. Any order: the website sorts them. Changes here don't change Fitco: change the class there too.",
      type: "array",
      of: [
        defineArrayMember({
          type: "object",
          name: "scheduledClass",
          title: "Class",
          fields: [
            defineField({
              name: "weekday",
              title: "Day",
              type: "number",
              options: { list: days },
              validation: (rule) => rule.required(),
            }),
            defineField({
              name: "startTime",
              title: "Start time",
              description: "24-hour studio time, like 07:00 or 18:30.",
              type: "string",
              validation: (rule) =>
                rule
                  .required()
                  .regex(time, { name: "24-hour time, like 07:00" }),
            }),
            defineField({
              name: "durationMinutes",
              title: "Length (minutes)",
              type: "number",
              initialValue: 50,
              // Two rules: the warning only for the length, so a long
              // class can still be published.
              validation: (rule: NumberRule) => [
                rule.required().integer().positive(),
                rule.max(120).warning("Over 2 hours: is that right?"),
              ],
            }),
            defineField({
              name: "kind",
              title: "Class",
              type: "string",
              options: { list: kinds, layout: "radio" },
              validation: (rule) => rule.required(),
            }),
            focusField("En"),
            focusField("Es"),
          ],
          // How each row looks in the list: "Monday 08:00 · Strength & Tempo"
          // / "Lower Body".
          preview: {
            select: {
              weekday: "weekday",
              startTime: "startTime",
              kind: "kind",
              focusEn: "focusEn",
            },
            prepare: ({ weekday, startTime, kind, focusEn }) => ({
              title: `${titleOf(days, weekday)} ${startTime ?? ""} · ${titleOf(kinds, kind)}`,
              subtitle: focusEn,
            }),
          },
        }),
      ],
      validation: (rule) => rule.required().min(1),
    }),
  ],
  // How it's named in the Studio.
  preview: {
    prepare: () => ({ title: "Weekly schedule" }),
  },
});
