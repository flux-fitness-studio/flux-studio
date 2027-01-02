// The shapes the /schedule page works with (FLU-145). The Sanity timetable
// (src/lib/sanity/schedule.ts) returns them, and the Fitco layer (FLU-146)
// and the page (FLU-142) use the same ones, so keep this shape exactly.
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6; // 0 = Sunday, like Date#getDay()
export type ClassKind = "bike" | "strength" | "sculpt"; // Bike & Beats, Strength & Tempo, Sculpt & Pulse
export type ScheduledClass = {
  weekday: Weekday;
  startTime: string; // "07:00", 24h, studio time (America/Mexico_City)
  durationMinutes: number;
  kind: ClassKind;
  focus?: string; // e.g. "Upper Body", already in the page's language
};
