import { describe, expect, it, vi } from "vitest";
import { studioDetailsType } from "./studioDetails";

// A field, or a field inside another one (like the address's street).
type Field = {
  name: string;
  type?: string;
  description?: string;
  validation?: unknown;
  fields?: Field[];
  of?: Field[];
  options?: { list?: { title: string; value: string }[] };
  preview?: {
    select?: Record<string, string>;
    prepare?: (value: Record<string, unknown>) => {
      title?: string;
      subtitle?: string;
    };
  };
};

const fields = studioDetailsType.fields as Field[];

// Finds one field of the form by its name.
function getField(name: string) {
  return fields.find((field) => field.name === name);
}

// Runs a field's validation with a fake rule, and returns the rule so a test
// can check what it asked for (required, at least, a pattern).
function runValidation(field: { validation?: unknown } | undefined) {
  const rule = {
    required: vi.fn(() => rule),
    min: vi.fn(() => rule),
    // Typed so a test can read the pattern it was given.
    regex: vi.fn<(pattern: RegExp) => unknown>((): unknown => rule),
  };
  const validation = field?.validation as
    ((r: typeof rule) => unknown) | undefined;
  validation?.(rule);
  return rule;
}

function asksToBeRequired(field: { validation?: unknown } | undefined) {
  return runValidation(field).required.mock.calls.length > 0;
}

// The pattern a field's text must match.
function patternOf(field: { validation?: unknown } | undefined) {
  return runValidation(field).regex.mock.calls[0]?.[0] as RegExp | undefined;
}

const addressField = (name: string) =>
  getField("address")?.fields?.find((field) => field.name === name);

// One row of the hours list: days, an opening time and a closing time.
const hoursRow = () => getField("hours")?.of?.[0];
const hoursRowField = (name: string) =>
  hoursRow()?.fields?.find((field) => field.name === name);

describe("Studio details form", () => {
  // The name, map pin, Google Maps link and Instagram stay in the code
  // (src/lib/site.ts): they almost never change.
  it("has the phone, address, and opening hours", () => {
    expect(fields.map((field) => field.name)).toEqual([
      "phone",
      "address",
      "hours",
    ]);
  });

  it.each(["phone", "address", "hours"])("has a required %s field", (name) => {
    expect(asksToBeRequired(getField(name))).toBe(true);
  });

  // Google trusts a business more when its details match everywhere, and the
  // website can't change Google Maps.
  it.each(["phone", "address", "hours"])(
    "reminds the owner to change %s on Google Maps too",
    (name) => {
      expect(getField(name)?.description).toMatch(/Google/);
    },
  );

  describe("phone", () => {
    // The website turns it into a tap-to-call link and the WhatsApp link, so
    // it has to start with + and the country code.
    it("is written the international way, like +52 954 127 3792", () => {
      const pattern = patternOf(getField("phone"));
      expect(pattern?.test("+52 954 127 3792")).toBe(true);
      expect(pattern?.test("954 127 3792")).toBe(false);
      expect(pattern?.test("+52 954 127 3792 ext 2")).toBe(false);
      // Ending in a space would break the call and WhatsApp links.
      expect(pattern?.test("+52 ")).toBe(false);
      expect(pattern?.test("+52 954 127 3792 ")).toBe(false);
    });

    it("tells the owner it's also the WhatsApp number", () => {
      expect(getField("phone")?.description).toMatch(/WhatsApp/);
    });
  });

  describe("address", () => {
    it("has a street, city, state, and postal code, all required", () => {
      const address = getField("address");
      expect(address?.type).toBe("object");
      expect(address?.fields?.map((field) => field.name)).toEqual([
        "street",
        "city",
        "region",
        "postalCode",
      ]);
      expect(address?.fields?.every(asksToBeRequired)).toBe(true);
    });

    it("has a 5-digit postal code", () => {
      const pattern = patternOf(addressField("postalCode"));
      expect(pattern?.test("70934")).toBe(true);
      expect(pattern?.test("7093")).toBe(false);
    });
  });

  describe("hours", () => {
    it("is a list of at least one row", () => {
      expect(getField("hours")?.type).toBe("array");
      expect(hoursRow()?.type).toBe("object");
      expect(runValidation(getField("hours")).min).toHaveBeenCalledWith(1);
    });

    it("has days, an opening time, and a closing time in each row, all required", () => {
      expect(hoursRow()?.fields?.map((field) => field.name)).toEqual([
        "days",
        "opens",
        "closes",
      ]);
      expect(hoursRow()?.fields?.every(asksToBeRequired)).toBe(true);
    });

    // A fixed list turns the days into checkboxes. The values are the English
    // day names search engines read (schema.org).
    it("has the days as checkboxes, Monday to Sunday", () => {
      expect(
        hoursRowField("days")?.options?.list?.map((day) => day.value),
      ).toEqual([
        "Monday",
        "Tuesday",
        "Wednesday",
        "Thursday",
        "Friday",
        "Saturday",
        "Sunday",
      ]);
      expect(runValidation(hoursRowField("days")).min).toHaveBeenCalledWith(1);
    });

    // 24-hour times, the format search engines read. The website writes them
    // the usual way for each language (6:30 AM in English).
    it.each(["opens", "closes"])(
      "has %s as a 24-hour time, like 06:30 or 17:00",
      (name) => {
        const pattern = patternOf(hoursRowField(name));
        expect(pattern?.test("06:30")).toBe(true);
        expect(pattern?.test("17:00")).toBe(true);
        expect(pattern?.test("6:30")).toBe(false);
        expect(pattern?.test("24:00")).toBe(false);
        expect(pattern?.test("6:30 AM")).toBe(false);
      },
    );

    // So the owner can tell the rows apart in the list without opening them.
    it("shows each row as its days and times in the list", () => {
      const prepare = hoursRow()?.preview?.prepare;
      expect(
        prepare?.({
          days: ["Saturday", "Sunday"],
          opens: "08:30",
          closes: "12:30",
        }),
      ).toEqual({ title: "Saturday, Sunday", subtitle: "08:30–12:30" });
    });
  });
});
