// hoursLine: one row of opening hours from Sanity (days, and 24-hour times)
// written the usual way for each language, for Visit us:
//   en: "Mon–Fri · 6:30–11:30 AM"   "Sat · 8:30 AM–12:30 PM"
//   es: "Lun–Vie · 6:30–11:30"      "Sáb · 8:30–12:30"
// The owner types the hours once (studio/schemaTypes/studioDetails.ts), so the
// English and Spanish lines always match.
// Tests: hours.test.ts

export type HoursRow = {
  // English day names, like "Monday" (the Studio's checkbox values).
  days: string[];
  // 24-hour times, like "06:30".
  opens: string;
  closes: string;
};

const week = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

// Short day names, in week order.
const shortDays: Record<string, string[]> = {
  en: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
  es: ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"],
};

// "Mon–Wed, Fri": 3 or more days in a row become a range; 1 or 2 are listed.
function dayText(days: string[], names: string[]): string {
  const indexes = days
    .map((day) => week.indexOf(day))
    .filter((index) => index >= 0)
    .sort((a, b) => a - b);

  // Group the days into runs of days in a row: [0,1,2,4] → [[0,1,2],[4]].
  const runs: number[][] = [];
  for (const index of indexes) {
    const run = runs.at(-1);
    if (run && run.at(-1) === index - 1) run.push(index);
    else runs.push([index]);
  }

  return runs
    .map((run) =>
      run.length >= 3
        ? `${names[run[0]]}–${names[run.at(-1)!]}`
        : run.map((index) => names[index]).join(", "),
    )
    .join(", ");
}

// "06:30" → { hour: 6, minutes: "30" }
function parse(time: string) {
  const [hour, minutes] = time.split(":");
  return { hour: Number(hour), minutes };
}

// English: 12-hour times. AM/PM is written once when both times share it:
// "6:30–11:30 AM", otherwise after each: "8:30 AM–12:30 PM".
function englishTimes(opens: string, closes: string): string {
  const [from, to] = [opens, closes].map((time) => {
    const { hour, minutes } = parse(time);
    return {
      text: `${hour % 12 || 12}:${minutes}`,
      half: hour < 12 ? "AM" : "PM",
    };
  });
  return from.half === to.half
    ? `${from.text}–${to.text} ${to.half}`
    : `${from.text} ${from.half}–${to.text} ${to.half}`;
}

// Spanish: 24-hour times, with no zero in front: "6:30–20:30".
function spanishTimes(opens: string, closes: string): string {
  const [from, to] = [opens, closes].map((time) => {
    const { hour, minutes } = parse(time);
    return `${hour}:${minutes}`;
  });
  return `${from}–${to}`;
}

// "es" gives Spanish; anything else gives English.
export function hoursLine(row: HoursRow, locale: string): string {
  const spanish = locale === "es";
  const days = dayText(row.days, spanish ? shortDays.es : shortDays.en);
  const times = spanish
    ? spanishTimes(row.opens, row.closes)
    : englishTimes(row.opens, row.closes);
  return `${days} · ${times}`;
}
