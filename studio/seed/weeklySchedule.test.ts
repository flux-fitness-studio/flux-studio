// The seed file Kanami imports once (docs/SANITY.md, FLU-145): the timetable
// read from Fitco on 2027-01-02. These tests check it fits the form, so the
// import can't put a row in the Studio that it would refuse.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

type Row = {
  _key: string;
  _type: string;
  weekday: number;
  startTime: string;
  durationMinutes: number;
  kind: string;
  focusEn?: string;
  focusEs?: string;
};

const lines = readFileSync(
  new URL("./weeklySchedule.ndjson", import.meta.url),
  "utf8",
)
  .split("\n")
  .filter((line) => line.trim() !== "");
const doc = JSON.parse(lines[0]) as {
  _id: string;
  _type: string;
  classes: Row[];
};
const rows = doc.classes;

// "Mon 07:00 bike" for each row of one kind, to compare with Fitco.
const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const label = (r: Row) =>
  `${days[r.weekday]} ${r.startTime} ${r.kind}${r.focusEn ? ` ${r.focusEn}` : ""}`;

describe("weekly schedule seed (FLU-145)", () => {
  it("is one document, the single weeklySchedule entry", () => {
    expect(lines).toHaveLength(1);
    expect(doc._id).toBe("weeklySchedule");
    expect(doc._type).toBe("weeklySchedule");
  });

  it("has Fitco's 25 classes, all 50 minutes", () => {
    expect(rows).toHaveLength(25);
    for (const r of rows) expect(r.durationMinutes).toBe(50);
  });

  it("gives every row a unique _key and the row's type", () => {
    expect(new Set(rows.map((r) => r._key)).size).toBe(rows.length);
    for (const r of rows) expect(r._type).toBe("scheduledClass");
  });

  it("uses only valid days, times and kinds", () => {
    for (const r of rows) {
      expect([0, 1, 2, 3, 4, 5, 6]).toContain(r.weekday);
      expect(r.startTime).toMatch(/^([01]\d|2[0-3]):[0-5]\d$/);
      expect(["bike", "strength", "sculpt"]).toContain(r.kind);
    }
  });

  it("gives every focus in both languages, or neither", () => {
    for (const r of rows) expect(Boolean(r.focusEn)).toBe(Boolean(r.focusEs));
  });

  it("matches the timetable read from Fitco on 01-02", () => {
    expect(rows.map(label).sort()).toEqual(
      [
        "Mon 07:00 bike",
        "Tue 07:00 bike",
        "Wed 07:00 bike",
        "Thu 07:00 bike",
        "Fri 07:00 bike",
        "Mon 08:00 strength Lower Body",
        "Tue 08:00 strength Upper Body",
        "Wed 08:00 strength Lower Body",
        "Thu 08:00 strength Upper Body",
        "Fri 08:00 strength Full Body",
        "Mon 09:15 sculpt",
        "Tue 09:15 sculpt",
        "Wed 09:15 sculpt",
        "Thu 09:15 sculpt",
        "Fri 09:15 sculpt",
        "Sat 09:15 strength Full Body",
        "Sun 09:15 strength Functional Full Body",
        "Mon 10:15 bike",
        "Fri 10:15 bike",
        "Sat 10:15 bike",
        "Sun 10:15 bike",
        "Tue 10:15 strength Glutes + Core",
        "Wed 10:15 strength Shoulders + Abs",
        "Thu 10:15 strength Functional GAP",
        "Sat 11:30 sculpt",
      ].sort(),
    );
  });

  it("has the Spanish focus names", () => {
    const spanish = Object.fromEntries(
      rows.filter((r) => r.focusEn).map((r) => [r.focusEn, r.focusEs]),
    );
    expect(spanish).toEqual({
      "Lower Body": "Tren inferior",
      "Upper Body": "Tren superior",
      "Full Body": "Cuerpo completo",
      "Functional Full Body": "Funcional cuerpo completo",
      "Glutes + Core": "Glúteos + core",
      "Shoulders + Abs": "Hombros + abs",
      "Functional GAP": "Funcional GAP",
    });
  });
});
