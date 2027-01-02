import { describe, expect, it } from "vitest";
import { weeklyScheduleType } from "./weeklySchedule";

// A field, or a field inside a row of the list.
type Field = {
  name: string;
  type?: string;
  title?: string;
  validation?: unknown;
  fields?: Field[];
  of?: Field[];
  options?: { list?: { title: string; value: string | number }[] };
  preview?: {
    select?: Record<string, string>;
    prepare?: (value: Record<string, unknown>) => {
      title?: string;
      subtitle?: string;
    };
  };
};

const fields = weeklyScheduleType.fields as unknown as Field[];

function getField(name: string) {
  const field = fields.find((f) => f.name === name);
  if (!field) throw new Error(`No field named ${name}`);
  return field;
}

// One row of the list: one class at one time on one day.
const row = () => getField("classes").of![0];
function rowField(name: string) {
  const field = row().fields?.find((f) => f.name === name);
  if (!field) throw new Error(`No row field named ${name}`);
  return field;
}

// Runs a field's validation with a fake rule that writes down which rules it
// asked for (required, regex, min, integer, warning…) and what it passed them.
function callsOf(field: Field) {
  const calls: { name: string; args: unknown[] }[] = [];
  const rule: unknown = new Proxy(
    {},
    {
      get:
        (_target, name) =>
        (...args: unknown[]) => {
          calls.push({ name: String(name), args });
          return rule;
        },
    },
  );
  (field.validation as ((r: unknown) => unknown) | undefined)?.(rule);
  return calls;
}

const rulesOf = (field: Field) => callsOf(field).map((call) => call.name);
const argOf = (field: Field, name: string) =>
  callsOf(field).find((call) => call.name === name)?.args[0];

describe("Weekly schedule form (FLU-145)", () => {
  // Tabs only work on a form's own fields, and this form's one field is the
  // list, so each row shows both focus fields, labelled by language instead.
  it("has no tabs", () => {
    expect("groups" in weeklyScheduleType).toBe(false);
  });

  it("has one list of classes, and nothing else", () => {
    expect(fields.map((field) => field.name)).toEqual(["classes"]);
    expect(getField("classes").type).toBe("array");
  });

  it("needs at least one class to publish", () => {
    expect(rulesOf(getField("classes"))).toContain("required");
    expect(argOf(getField("classes"), "min")).toBe(1);
  });

  it("has a row with day, start time, length, class and focus in each language", () => {
    expect(row().fields?.map((field) => field.name)).toEqual([
      "weekday",
      "startTime",
      "durationMinutes",
      "kind",
      "focusEn",
      "focusEs",
    ]);
  });

  it.each(["weekday", "startTime", "durationMinutes", "kind"])(
    "%s is required",
    (name) => {
      expect(rulesOf(rowField(name))).toContain("required");
    },
  );

  it.each(["focusEn", "focusEs"])("%s is optional", (name) => {
    expect(rulesOf(rowField(name))).not.toContain("required");
  });

  it("labels each focus with its language", () => {
    expect(rowField("focusEn").title).toMatch(/English/);
    expect(rowField("focusEs").title).toMatch(/español/);
  });

  it.each(["focusEn", "focusEs"])(
    "warns when %s is over 30 characters",
    (name) => {
      expect(argOf(rowField(name), "max")).toBe(30);
      expect(rulesOf(rowField(name))).toContain("warning");
    },
  );

  // Numbers like Date#getDay(), so the website needs no lookup table.
  it("picks the day from Monday to Sunday, stored as 0 = Sunday", () => {
    const list = rowField("weekday").options?.list;
    expect(list?.map((day) => day.title)).toEqual([
      "Monday",
      "Tuesday",
      "Wednesday",
      "Thursday",
      "Friday",
      "Saturday",
      "Sunday",
    ]);
    expect(list?.map((day) => day.value)).toEqual([1, 2, 3, 4, 5, 6, 0]);
  });

  it("picks the class from the 3 kinds", () => {
    expect(rowField("kind").options?.list?.map((k) => k.value)).toEqual([
      "bike",
      "strength",
      "sculpt",
    ]);
  });

  describe("start time", () => {
    const pattern = () => argOf(rowField("startTime"), "regex") as RegExp;

    it.each(["07:00", "09:15", "23:59", "00:00"])("accepts %s", (time) => {
      expect(pattern().test(time)).toBe(true);
    });

    it.each(["7:00", "24:00", "09:60", "9am", "07:00 "])(
      "refuses %s",
      (time) => {
        expect(pattern().test(time)).toBe(false);
      },
    );
  });

  it("asks for whole minutes, more than 0, and warns past 2 hours", () => {
    const field = rowField("durationMinutes");
    expect(field.type).toBe("number");
    expect(rulesOf(field)).toEqual(
      expect.arrayContaining(["integer", "positive", "max", "warning"]),
    );
    expect(argOf(field, "max")).toBe(120);
  });

  it("shows each row as its day, time and class", () => {
    const prepare = row().preview!.prepare!;
    expect(
      prepare({
        weekday: 1,
        startTime: "08:00",
        kind: "strength",
        focusEn: "Lower Body",
      }),
    ).toEqual({
      title: "Monday 08:00 · Strength & Tempo",
      subtitle: "Lower Body",
    });
  });
});
