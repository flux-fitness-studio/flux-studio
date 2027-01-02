// WeekSchedule (FLU-142): the /schedule page's day picker and that day's
// classes. The timetable comes from Sanity; this week's coaches come from
// Fitco as a promise, and show up once it answers. No spots are shown.
// The classes here are fake ones (CONTRIBUTING.md).
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import en from "@/dictionaries/en.json";
import es from "@/dictionaries/es.json";
import type { LiveClass } from "@/lib/fitco";
import type { ScheduledClass } from "@/lib/schedule/types";
import { fitcoScheduleUrl } from "@/lib/site";
import { WeekSchedule } from "./WeekSchedule";

const classes: ScheduledClass[] = [
  { weekday: 0, startTime: "09:00", durationMinutes: 50, kind: "sculpt" },
  { weekday: 1, startTime: "07:00", durationMinutes: 50, kind: "bike" },
  {
    weekday: 1,
    startTime: "18:00",
    durationMinutes: 60,
    kind: "strength",
    focus: "TEST FOCUS",
  },
  { weekday: 3, startTime: "08:00", durationMinutes: 50, kind: "sculpt" },
];

const live: LiveClass[] = [
  { date: "2027-01-04", weekday: 1, startTime: "07:00", coach: "TEST COACH" },
];

// Wednesday 2027-01-06, 10:00 in La Punta (UTC-6).
const WEDNESDAY = new Date("2027-01-06T16:00:00Z");

// Only Date is faked, so Testing Library's own waiting still works.
function setStudioNow(date: Date) {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(date);
}

async function renderSchedule(
  locale: "en" | "es" = "en",
  coaches: Promise<LiveClass[] | null> = Promise.resolve(live),
) {
  // act: lets the promise settle before the test looks.
  await act(async () => {
    render(
      <WeekSchedule
        classes={classes}
        coaches={coaches}
        labels={{ en, es }[locale].schedule}
      />,
    );
  });
}

const labels = en.schedule;

function dayButtons() {
  const group = screen.getByRole("group", { name: labels.chooseDay });
  return within(group).getAllByRole("button");
}

function selectedDay() {
  return dayButtons().filter((b) => b.getAttribute("aria-pressed") === "true");
}

// The class list for the day on screen.
function classList() {
  return screen.getByRole("list", { name: /./ });
}

beforeEach(() => setStudioNow(WEDNESDAY));
afterEach(() => vi.useRealTimers());

describe("WeekSchedule", () => {
  describe("day picker", () => {
    it("is a group of 7 buttons, Monday first and Sunday last", async () => {
      await renderSchedule();
      expect(dayButtons().map((b) => b.textContent)).toEqual([
        "MonMonday",
        "TueTuesday",
        "WedWednesday",
        "ThuThursday",
        "FriFriday",
        "SatSaturday",
        "SunSunday",
      ]);
    });

    it("gives each button the full day name for screen readers", async () => {
      await renderSchedule();
      screen.getByRole("button", { name: "Monday" });
      screen.getByRole("button", { name: "Sunday" });
    });

    it("selects today on the studio's clock, and marks it as today", async () => {
      await renderSchedule();
      expect(selectedDay()).toEqual([
        screen.getByRole("button", { name: "Wednesday" }),
      ]);
      expect(
        screen
          .getByRole("button", { name: "Wednesday" })
          .getAttribute("aria-current"),
      ).toBe("date");
      expect(
        screen
          .getByRole("button", { name: "Monday" })
          .getAttribute("aria-current"),
      ).toBeNull();
    });

    it("selects Sunday late on Sunday night, though UTC is already Monday", async () => {
      setStudioNow(new Date("2027-01-04T04:00:00Z")); // Sun 22:00 in La Punta
      await renderSchedule();
      expect(selectedDay()).toEqual([
        screen.getByRole("button", { name: "Sunday" }),
      ]);
    });

    it("shows another day's classes when its button is pressed", async () => {
      const user = userEvent.setup();
      await renderSchedule();
      await user.click(screen.getByRole("button", { name: "Monday" }));
      expect(selectedDay()).toEqual([
        screen.getByRole("button", { name: "Monday" }),
      ]);
      expect(within(classList()).getAllByRole("listitem")).toHaveLength(2);
      screen.getByRole("heading", { level: 2, name: "Monday" });
    });

    it("works with the keyboard (Tab to a day, Enter to pick it)", async () => {
      const user = userEvent.setup();
      await renderSchedule();
      screen.getByRole("button", { name: "Tuesday" }).focus();
      await user.keyboard("{Shift>}{Tab}{/Shift}{Enter}");
      expect(selectedDay()).toEqual([
        screen.getByRole("button", { name: "Monday" }),
      ]);
    });
  });

  describe("the day's classes", () => {
    it("names the day on screen in an h2 and lists only its classes", async () => {
      await renderSchedule();
      screen.getByRole("heading", { level: 2, name: "Wednesday" });
      const items = within(classList()).getAllByRole("listitem");
      expect(items).toHaveLength(1);
      within(items[0]).getByText("08:00");
      within(items[0]).getByText(labels.classNames.sculpt);
    });

    it("shows each class's time, length, name (by kind) and focus, in time order", async () => {
      const user = userEvent.setup();
      await renderSchedule();
      await user.click(screen.getByRole("button", { name: "Monday" }));
      const [first, second] = within(classList()).getAllByRole("listitem");
      within(first).getByText("07:00");
      within(first).getByText(labels.classNames.bike);
      within(first).getByText(`50 ${labels.minutes}`);
      within(second).getByText("18:00");
      within(second).getByText(labels.classNames.strength);
      within(second).getByText("TEST FOCUS");
      within(second).getByText(`60 ${labels.minutes}`);
    });

    it("says so on a day without classes", async () => {
      const user = userEvent.setup();
      await renderSchedule();
      await user.click(screen.getByRole("button", { name: "Friday" }));
      screen.getByText(labels.noClasses);
      expect(screen.queryByRole("link")).toBeNull();
    });

    it("adds this week's coach from Fitco when it has one", async () => {
      const user = userEvent.setup();
      await renderSchedule();
      await user.click(screen.getByRole("button", { name: "Monday" }));
      const [first, second] = within(classList()).getAllByRole("listitem");
      within(first).getByText(`${labels.with} TEST COACH`);
      expect(within(second).queryByText(new RegExp(labels.with))).toBeNull();
    });

    it("shows the classes without coaches when Fitco didn't answer", async () => {
      const user = userEvent.setup();
      await renderSchedule("en", Promise.resolve(null));
      await user.click(screen.getByRole("button", { name: "Monday" }));
      expect(within(classList()).getAllByRole("listitem")).toHaveLength(2);
      expect(screen.queryByText(/TEST COACH/)).toBeNull();
    });

    it("shows the classes before Fitco answers, and the coach when it does", async () => {
      const user = userEvent.setup();
      let answer: (value: LiveClass[]) => void = () => {};
      const waiting = new Promise<LiveClass[]>((resolve) => {
        answer = resolve;
      });
      await renderSchedule("en", waiting);
      await user.click(screen.getByRole("button", { name: "Monday" }));
      expect(within(classList()).getAllByRole("listitem")).toHaveLength(2);
      expect(screen.queryByText(/TEST COACH/)).toBeNull();
      await act(async () => answer(live));
      await screen.findByText(`${labels.with} TEST COACH`);
    });

    it("never shows spots left", async () => {
      await renderSchedule();
      expect(document.body.textContent).not.toMatch(/spot|lugar/i);
    });

    // FLU-143: Fitco opens in the same tab, so the Back button returns here.
    it("has a Book link per class to the Fitco schedule, in the same tab", async () => {
      const user = userEvent.setup();
      await renderSchedule();
      await user.click(screen.getByRole("button", { name: "Monday" }));
      const links = within(classList()).getAllByRole("link");
      expect(links).toHaveLength(2);
      for (const link of links) {
        expect(link.getAttribute("href")).toBe(fitcoScheduleUrl);
        expect(link.getAttribute("target")).toBeNull();
      }
    });

    it("names each Book link after its class, so screen readers can tell them apart", async () => {
      const user = userEvent.setup();
      await renderSchedule();
      await user.click(screen.getByRole("button", { name: "Monday" }));
      screen.getByRole("link", {
        name: `${labels.book} ${labels.classNames.bike} 07:00`,
      });
      screen.getByRole("link", {
        name: `${labels.book} ${labels.classNames.strength} 18:00`,
      });
    });
  });

  it("uses the Spanish labels on the Spanish page", async () => {
    await renderSchedule("es");
    screen.getByRole("group", { name: es.schedule.chooseDay });
    screen.getByRole("heading", { level: 2, name: "Miércoles" });
    screen.getByRole("link", {
      name: `${es.schedule.book} ${es.schedule.classNames.sculpt} 08:00`,
    });
  });
});
