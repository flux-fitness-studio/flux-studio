import { describe, expect, it } from "vitest";
import { hoursLine } from "./hours";

const weekdays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];

describe("hoursLine", () => {
  // The lines the site showed before the hours moved into Sanity, so nothing
  // changes for visitors.
  it("writes the current hours the way the site already shows them", () => {
    const rows = [
      { days: weekdays, opens: "06:30", closes: "11:30" },
      { days: ["Saturday"], opens: "08:30", closes: "12:30" },
      { days: ["Sunday"], opens: "08:30", closes: "12:30" },
    ];
    expect(rows.map((row) => hoursLine(row, "en"))).toEqual([
      "Mon–Fri · 6:30–11:30 AM",
      "Sat · 8:30 AM–12:30 PM",
      "Sun · 8:30 AM–12:30 PM",
    ]);
    expect(rows.map((row) => hoursLine(row, "es"))).toEqual([
      "Lun–Vie · 6:30–11:30",
      "Sáb · 8:30–12:30",
      "Dom · 8:30–12:30",
    ]);
  });

  describe("times", () => {
    it("writes afternoon times in English with PM", () => {
      const row = { days: ["Monday"], opens: "16:00", closes: "20:30" };
      expect(hoursLine(row, "en")).toBe("Mon · 4:00–8:30 PM");
    });

    it("writes midnight as 12 AM in English", () => {
      const row = { days: ["Monday"], opens: "00:00", closes: "06:00" };
      expect(hoursLine(row, "en")).toBe("Mon · 12:00–6:00 AM");
    });

    it("keeps 24-hour times in Spanish, with no zero in front", () => {
      const row = { days: ["Monday"], opens: "06:30", closes: "20:30" };
      expect(hoursLine(row, "es")).toBe("Lun · 6:30–20:30");
    });
  });

  describe("days", () => {
    // Two days in a row read better as a list than as a range.
    it("lists two days in a row", () => {
      const row = {
        days: ["Saturday", "Sunday"],
        opens: "08:30",
        closes: "12:30",
      };
      expect(hoursLine(row, "en")).toBe("Sat, Sun · 8:30 AM–12:30 PM");
      expect(hoursLine(row, "es")).toBe("Sáb, Dom · 8:30–12:30");
    });

    it("splits days with gaps into ranges and single days", () => {
      const days = ["Monday", "Tuesday", "Wednesday", "Friday"];
      const row = { days, opens: "06:30", closes: "11:30" };
      expect(hoursLine(row, "en")).toBe("Mon–Wed, Fri · 6:30–11:30 AM");
    });

    // The owner can tick the checkboxes in any order.
    it("puts the days in week order", () => {
      const days = ["Wednesday", "Monday", "Tuesday"];
      const row = { days, opens: "06:30", closes: "11:30" };
      expect(hoursLine(row, "es")).toBe("Lun–Mié · 6:30–11:30");
    });
  });
});
