// WeekSchedule (FLU-142): the /schedule page's day picker and that day's
// classes. The picker shows 7 days from today (studio time), each with its
// date, and the picked day is kept in the address (?day=). On today, a
// class that has started says In progress until its length is up, then
// Finished, greyed out, instead of offering Book. The timetable comes from
// Sanity; the coaches come from Fitco as a promise, joined on date + start
// time. No spots are shown. The classes here are fake ones (CONTRIBUTING.md).
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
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
  { weekday: 3, startTime: "18:00", durationMinutes: 50, kind: "bike" },
];

const live: LiveClass[] = [
  // Last Monday: must not show on next Monday (the 11th).
  { date: "2027-01-04", weekday: 1, startTime: "07:00", coach: "OLD COACH" },
  { date: "2027-01-11", weekday: 1, startTime: "07:00", coach: "TEST COACH" },
];

// Wednesday 2027-01-06, 10:00 in La Punta (UTC-6).
const WEDNESDAY_10AM = new Date("2027-01-06T16:00:00Z");

// Only Date (and, where asked, the timers) is faked, so Testing Library's
// own waiting still works.
function setStudioNow(date: Date, fakeTimers = false) {
  vi.useFakeTimers({
    toFake: fakeTimers ? ["Date", "setInterval", "clearInterval"] : ["Date"],
  });
  vi.setSystemTime(date);
}

function schedule(
  locale: "en" | "es" = "en",
  coaches: Promise<LiveClass[] | null> = Promise.resolve(live),
) {
  return (
    <WeekSchedule
      classes={classes}
      coaches={coaches}
      labels={{ en, es }[locale].schedule}
      locale={locale}
    />
  );
}

async function renderSchedule(
  locale: "en" | "es" = "en",
  coaches?: Promise<LiveClass[] | null>,
) {
  // act: lets the promise settle before the test looks.
  await act(async () => {
    render(schedule(locale, coaches));
  });
}

const labels = en.schedule;

function dayButtons(name = labels.chooseDay) {
  const group = screen.getByRole("group", { name });
  return within(group).getAllByRole("button");
}

// What a day button shows (its short name and date), not what it reads out.
function shown(button: HTMLElement) {
  return button.querySelector('[aria-hidden="true"]')?.textContent;
}

function selectedDay() {
  return dayButtons().filter((b) => b.getAttribute("aria-pressed") === "true");
}

// The class list for the day on screen.
function classList() {
  return screen.getByRole("list", { name: /./ });
}

// The row (list item) of the class at this time.
function rowAt(time: string) {
  const row = within(classList()).getByText(time).closest("li");
  if (!row) throw new Error(`no class at ${time}`);
  return row;
}

async function pick(name: string) {
  await userEvent.setup().click(screen.getByRole("button", { name }));
}

beforeEach(() => setStudioNow(WEDNESDAY_10AM));
// A picked day stays in the address (?day=), so every test starts clean.
afterEach(() => {
  vi.useRealTimers();
  window.history.replaceState(null, "", "/");
});

describe("WeekSchedule", () => {
  describe("day picker", () => {
    it("shows 7 days from today, each with its date", async () => {
      await renderSchedule();
      expect(dayButtons().map(shown)).toEqual([
        "Wed 6",
        "Thu 7",
        "Fri 8",
        "Sat 9",
        "Sun 10",
        "Mon 11",
        "Tue 12",
      ]);
    });

    it("gives each button the full day and date for screen readers", async () => {
      await renderSchedule();
      screen.getByRole("button", { name: "Wednesday, January 6" });
      screen.getByRole("button", { name: "Tuesday, January 12" });
    });

    it("selects today and marks it as today", async () => {
      await renderSchedule();
      const today = screen.getByRole("button", {
        name: "Wednesday, January 6",
      });
      expect(selectedDay()).toEqual([today]);
      expect(today.getAttribute("aria-current")).toBe("date");
      expect(
        screen
          .getByRole("button", { name: "Thursday, January 7" })
          .getAttribute("aria-current"),
      ).toBeNull();
      screen.getByText(labels.today);
    });

    // Measured 01-02: a dot placed over the button's bottom edge touched the
    // date. It sits in the label's own column instead, under the date.
    it("puts today's dot under the date, in the label, not over the button's edge", async () => {
      await renderSchedule();
      const label = dayButtons()[0].querySelector('[aria-hidden="true"]')!;
      const dot = label.lastElementChild!;
      expect(dot.className).toContain("rounded-full");
      expect(dot.className).not.toContain("absolute");
      expect(dot.className).not.toContain("invisible");
      // Every other day keeps the same space, so the dates line up.
      const other = dayButtons()[1].querySelector('[aria-hidden="true"]')!;
      expect(other.lastElementChild!.className).toContain("invisible");
    });

    it("starts on Sunday late on Sunday night, though UTC is already Monday", async () => {
      setStudioNow(new Date("2027-01-04T04:00:00Z")); // Sun 3, 22:00 in La Punta
      await renderSchedule();
      expect(shown(dayButtons()[0])).toBe("Sun 3");
      expect(selectedDay()).toEqual([dayButtons()[0]]);
    });

    it("shows another day's classes when its button is pressed", async () => {
      await renderSchedule();
      await pick("Monday, January 11");
      expect(selectedDay()).toEqual([
        screen.getByRole("button", { name: "Monday, January 11" }),
      ]);
      expect(within(classList()).getAllByRole("listitem")).toHaveLength(2);
      screen.getByRole("heading", { level: 2, name: "Monday, January 11" });
      expect(screen.queryByText(labels.today)).toBeNull();
    });

    it("works with the keyboard (Tab to a day, Enter to pick it)", async () => {
      const user = userEvent.setup();
      await renderSchedule();
      screen.getByRole("button", { name: "Wednesday, January 6" }).focus();
      await user.keyboard("{Tab}{Enter}");
      expect(selectedDay()).toEqual([
        screen.getByRole("button", { name: "Thursday, January 7" }),
      ]);
    });

    // 01-02: the picked day is kept in the address (?day=2027-01-11), so
    // Book on Fitco, then Back, reopens on it. replaceState: a tap adds no
    // history entry, so Back still leaves the page.
    describe("the picked day in the address", () => {
      function openAt(url: string) {
        window.history.replaceState(null, "", url);
      }

      it("puts the picked day in the address without adding a history entry", async () => {
        openAt("/en/schedule");
        await renderSchedule();
        const entries = window.history.length;
        await pick("Monday, January 11");
        expect(window.location.pathname).toBe("/en/schedule");
        expect(window.location.search).toBe("?day=2027-01-11");
        await pick("Thursday, January 7");
        expect(window.location.search).toBe("?day=2027-01-07");
        expect(window.history.length).toBe(entries);
      });

      it("keeps the address's other parts", async () => {
        openAt("/en/schedule?utm_source=test#top");
        await renderSchedule();
        await pick("Friday, January 8");
        const url = new URL(window.location.href);
        expect(url.searchParams.get("utm_source")).toBe("test");
        expect(url.searchParams.get("day")).toBe("2027-01-08");
        expect(url.hash).toBe("#top");
      });

      it("opens on the day in the address (back from Fitco)", async () => {
        openAt("/en/schedule?day=2027-01-11");
        await renderSchedule();
        expect(selectedDay()).toEqual([
          screen.getByRole("button", { name: "Monday, January 11" }),
        ]);
        screen.getByRole("heading", { level: 2, name: "Monday, January 11" });
      });

      it("reopens on the picked day after leaving and coming back", async () => {
        openAt("/en/schedule");
        const { unmount } = render(schedule());
        await act(async () => {});
        await pick("Saturday, January 9");
        unmount(); // off to Fitco…
        await renderSchedule(); // …and Back
        expect(selectedDay()).toEqual([
          screen.getByRole("button", { name: "Saturday, January 9" }),
        ]);
      });

      it.each([
        ["a past day", "2027-01-05"],
        ["a day after the 7", "2027-01-13"],
        ["something that isn't a date", "monday"],
        ["nothing", ""],
      ])("opens on today for %s", async (_, day) => {
        openAt(`/en/schedule?day=${day}`);
        await renderSchedule();
        expect(selectedDay()).toEqual([
          screen.getByRole("button", { name: "Wednesday, January 6" }),
        ]);
      });
    });

    // The server builds the page once, before anyone visits, so it can't
    // know today's date: its HTML shows Monday to Sunday, no dates, nothing
    // finished, until the browser starts.
    it("shows Monday to Sunday without dates in the first HTML", () => {
      const html = renderToString(schedule());
      const page = new DOMParser().parseFromString(html, "text/html");
      const buttons = [...page.querySelectorAll("button")];
      expect(buttons.map((b) => b.textContent)).toEqual([
        "MonMonday",
        "TueTuesday",
        "WedWednesday",
        "ThuThursday",
        "FriFriday",
        "SatSaturday",
        "SunSunday",
      ]);
      expect(html).not.toContain("January");
      expect(html).not.toContain(labels.finished);
    });
  });

  describe("the day's classes", () => {
    it("names the day in an h2 and lists only its classes", async () => {
      await renderSchedule();
      screen.getByRole("heading", { level: 2, name: "Wednesday, January 6" });
      expect(within(classList()).getAllByRole("listitem")).toHaveLength(2);
    });

    it("shows each class's time, length, name (by kind) and focus, in time order", async () => {
      await renderSchedule();
      await pick("Monday, January 11");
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
      await renderSchedule();
      await pick("Friday, January 8");
      screen.getByText(labels.noClasses);
      expect(screen.queryByRole("link")).toBeNull();
    });

    it("adds the coach Fitco has for that date, not the same weekday last week", async () => {
      await renderSchedule();
      await pick("Monday, January 11");
      within(rowAt("07:00")).getByText(`${labels.with} TEST COACH`);
      expect(screen.queryByText(/OLD COACH/)).toBeNull();
      expect(within(rowAt("18:00")).queryByText(new RegExp(labels.with))).toBe(
        null,
      );
    });

    it("shows the classes without coaches when Fitco didn't answer", async () => {
      await renderSchedule("en", Promise.resolve(null));
      await pick("Monday, January 11");
      expect(within(classList()).getAllByRole("listitem")).toHaveLength(2);
      expect(screen.queryByText(/COACH/)).toBeNull();
    });

    it("shows the classes before Fitco answers, and the coach when it does", async () => {
      let answer: (value: LiveClass[]) => void = () => {};
      const waiting = new Promise<LiveClass[]>((resolve) => {
        answer = resolve;
      });
      await renderSchedule("en", waiting);
      await pick("Monday, January 11");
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
      await renderSchedule();
      await pick("Monday, January 11");
      const links = within(classList()).getAllByRole("link");
      expect(links).toHaveLength(2);
      for (const link of links) {
        expect(link.getAttribute("href")).toBe(fitcoScheduleUrl);
        expect(link.getAttribute("target")).toBeNull();
      }
    });

    // The hand-off to Fitco is obvious: "Book on Fitco ↗". The arrow is
    // drawn, and hidden from screen readers.
    it("says Book on Fitco with a drawn arrow that screen readers skip", async () => {
      await renderSchedule();
      const link = within(rowAt("18:00")).getByRole("link");
      expect(link.textContent).toContain(labels.book);
      expect(link.textContent).not.toContain("↗");
      expect(link.querySelector("svg")?.getAttribute("aria-hidden")).toBe(
        "true",
      );
    });

    it("names each Book link after its class, so screen readers can tell them apart", async () => {
      await renderSchedule();
      await pick("Monday, January 11");
      screen.getByRole("link", {
        name: `${labels.book} ${labels.classNames.bike} 07:00`,
      });
      screen.getByRole("link", {
        name: `${labels.book} ${labels.classNames.strength} 18:00`,
      });
    });
  });

  describe("classes that have started (today only)", () => {
    // Wednesday 08:20: the 08:00 class (50 minutes) is on.
    it("says In progress, not Book, while today's class is on, a little less grey", async () => {
      setStudioNow(new Date("2027-01-06T14:20:00Z"));
      await renderSchedule();
      const on = rowAt("08:00");
      within(on).getByText(labels.inProgress);
      expect(within(on).queryByText(labels.finished)).toBeNull();
      expect(within(on).queryByRole("link")).toBeNull();
      expect(within(on).queryByRole("button")).toBeNull();
      expect(on.className).toContain("text-brand-black/75");
    });

    it("greys out today's started class and says Finished instead of Book", async () => {
      await renderSchedule(); // Wednesday 10:00
      const started = rowAt("08:00");
      within(started).getByText(labels.finished);
      expect(within(started).queryByRole("link")).toBeNull();
      expect(within(started).queryByRole("button")).toBeNull();
      expect(started.className).toContain("text-brand-black/60");
    });

    it("keeps today's later classes bookable", async () => {
      await renderSchedule();
      const later = rowAt("18:00");
      within(later).getByRole("link");
      expect(within(later).queryByText(labels.finished)).toBeNull();
      expect(later.className).not.toContain("text-brand-black/60");
    });

    it("keeps an earlier time on another day bookable", async () => {
      await renderSchedule();
      await pick("Monday, January 11");
      within(rowAt("07:00")).getByRole("link");
      expect(screen.queryByText(labels.finished)).toBeNull();
    });

    it("turns a class In progress when it starts, and Finished when it ends, while the page is open", async () => {
      setStudioNow(new Date("2027-01-06T23:59:00Z"), true); // Wed 17:59
      await renderSchedule();
      within(rowAt("18:00")).getByRole("link");
      await act(async () => {
        vi.advanceTimersByTime(60_000); // 18:00
      });
      within(rowAt("18:00")).getByText(labels.inProgress);
      expect(within(rowAt("18:00")).queryByRole("link")).toBeNull();
      await act(async () => {
        vi.advanceTimersByTime(50 * 60_000); // 18:50: 50 minutes later
      });
      within(rowAt("18:00")).getByText(labels.finished);
      expect(within(rowAt("18:00")).queryByRole("link")).toBeNull();
    });
  });

  it("uses the Spanish labels and dates on the Spanish page", async () => {
    await renderSchedule("es");
    expect(shown(dayButtons(es.schedule.chooseDay)[0])).toBe("mié 6");
    screen.getByRole("heading", { level: 2, name: "miércoles, 6 de enero" });
    within(rowAt("08:00")).getByText(es.schedule.finished);
    expect(es.schedule.inProgress).toBe("En curso");
    expect(en.schedule.inProgress).toBe("In progress");
    screen.getByRole("link", {
      name: `${es.schedule.book} ${es.schedule.classNames.bike} 18:00`,
    });
  });
});
