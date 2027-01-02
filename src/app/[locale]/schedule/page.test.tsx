// Schedule page (FLU-142): /en/schedule and /es/schedule show Flux's weekly
// timetable from Sanity (getWeeklySchedule), with this week's coaches from
// Fitco (getFitcoWeek) when it answers. Booking happens on Fitco, in the same
// tab (FLU-143). Until the timetable is published: the title, the intro and
// a "See the schedule on Fitco" button. Sanity and Fitco are faked here
// (CONTRIBUTING.md); WeekSchedule.test.tsx covers the day picker itself.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";
import { connection } from "next/server";
import en from "@/dictionaries/en.json";
import es from "@/dictionaries/es.json";
import { getFitcoWeek } from "@/lib/fitco";
import { getWeeklySchedule } from "@/lib/sanity/schedule";
import type { ScheduledClass } from "@/lib/schedule/types";
import { fitcoScheduleUrl, siteUrl } from "@/lib/site";
import SchedulePage, { generateMetadata } from "./page";

vi.mock("@/lib/sanity/schedule", () => ({ getWeeklySchedule: vi.fn() }));
vi.mock("@/lib/fitco", () => ({ getFitcoWeek: vi.fn() }));
vi.mock("next/server", () => ({ connection: vi.fn(async () => {}) }));

const dicts = { en, es };

// Wednesday in La Punta.
const WEDNESDAY = new Date("2027-01-06T16:00:00Z");

const timetable: ScheduledClass[] = [
  { weekday: 3, startTime: "08:00", durationMinutes: 50, kind: "sculpt" },
];

const params = (locale: string) => ({
  params: Promise.resolve({ locale }),
});

// The page is an async Server Component: call it like a function with the
// URL's params, then render what it returns (and let Fitco's promise settle).
async function renderPage(locale: string) {
  const page = await SchedulePage(params(locale));
  await act(async () => {
    render(page);
  });
}

const notFoundError = { digest: expect.stringContaining("404") };

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(WEDNESDAY);
  vi.mocked(getWeeklySchedule).mockReset();
  vi.mocked(getWeeklySchedule).mockResolvedValue(timetable);
  vi.mocked(getFitcoWeek).mockReset();
  vi.mocked(getFitcoWeek).mockResolvedValue([
    { date: "2027-01-06", weekday: 3, startTime: "08:00", coach: "TEST COACH" },
  ]);
  vi.mocked(connection).mockClear();
});
afterEach(() => vi.useRealTimers());

describe("SchedulePage", () => {
  it("is 'not found' for a language the site doesn't have", async () => {
    await expect(renderPage("fr")).rejects.toMatchObject(notFoundError);
    expect(getWeeklySchedule).not.toHaveBeenCalled();
  });

  describe.each(["en", "es"] as const)(
    "with the timetable in Sanity (%s)",
    (locale) => {
      const dict = dicts[locale].schedule;

      it("asks Sanity for the timetable in this language", async () => {
        await renderPage(locale);
        expect(getWeeklySchedule).toHaveBeenCalledWith(locale);
      });

      it("shows the title as the only h1, below the Header, with the intro", async () => {
        await renderPage(locale);
        const title = screen.getByRole("heading", { level: 1 });
        expect(title.textContent).toBe(dict.title);
        expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
        expect(title.closest("section")?.classList.contains("py-section")).toBe(
          true,
        );
        expect(title.closest("main")?.classList.contains("pt-16")).toBe(true);
        screen.getByText(dict.intro);
      });

      it("shows today's classes with the day picker", async () => {
        await renderPage(locale);
        screen.getByRole("group", { name: dict.chooseDay });
        screen.getByText(dict.classNames.sculpt);
      });

      // Fitco's call reads the time, so it waits for a real visit
      // (connection) instead of running while the page is built.
      it("asks Fitco for this week's coaches at request time, and shows them", async () => {
        await renderPage(locale);
        expect(connection).toHaveBeenCalled();
        expect(getFitcoWeek).toHaveBeenCalled();
        await screen.findByText(`${dict.with} TEST COACH`);
      });

      it("still shows the classes when Fitco doesn't answer", async () => {
        vi.mocked(getFitcoWeek).mockResolvedValue(null);
        await renderPage(locale);
        screen.getByText(dict.classNames.sculpt);
        expect(screen.queryByText(/TEST COACH/)).toBeNull();
      });

      // Above the list, at body text size, so it's read before Book.
      it("says that booking opens on Fitco, above the day picker, at body size", async () => {
        await renderPage(locale);
        const note = screen.getByText(dict.fitcoNote);
        const picker = screen.getByRole("group", { name: dict.chooseDay });
        expect(note.compareDocumentPosition(picker)).toBe(
          Node.DOCUMENT_POSITION_FOLLOWING,
        );
        expect(note.className).not.toMatch(/text-\[/);
      });
    },
  );

  it.each([
    ["en", "Booking opens on Fitco."],
    ["es", "La reserva se abre en Fitco."],
  ] as const)("writes the Fitco note in %s as FLU-143 asks", (locale, note) => {
    expect(dicts[locale].schedule.fitcoNote).toBe(note);
  });

  it.each([
    ["en", "Book on Fitco", "See the schedule on Fitco"],
    ["es", "Reserva en Fitco", "Ver los horarios en Fitco"],
  ] as const)(
    "names Fitco on the %s Book buttons",
    (locale, book, seeSchedule) => {
      expect(dicts[locale].schedule.book).toBe(book);
      expect(dicts[locale].schedule.seeSchedule).toBe(seeSchedule);
    },
  );

  describe.each(["en", "es"] as const)(
    "while the timetable isn't published (%s)",
    (locale) => {
      const dict = dicts[locale].schedule;
      beforeEach(() => {
        vi.mocked(getWeeklySchedule).mockResolvedValue(null);
      });

      it("shows the title, the intro and a See the schedule on Fitco button in the same tab", async () => {
        await renderPage(locale);
        expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(
          dict.title,
        );
        screen.getByText(dict.intro);
        const link = screen.getByRole("link", { name: dict.seeSchedule });
        expect(link.getAttribute("href")).toBe(fitcoScheduleUrl);
        expect(link.getAttribute("target")).toBeNull();
        const note = screen.getByText(dict.fitcoNote);
        expect(note.compareDocumentPosition(link)).toBe(
          Node.DOCUMENT_POSITION_FOLLOWING,
        );
      });

      it("shows no day picker and doesn't ask Fitco", async () => {
        await renderPage(locale);
        expect(screen.queryByRole("group")).toBeNull();
        expect(getFitcoWeek).not.toHaveBeenCalled();
      });
    },
  );

  describe("generateMetadata", () => {
    it("gives the English page a short keyword title", async () => {
      const metadata = await generateMetadata(params("en"));
      expect(metadata.title).toBe("Class Schedule in Puerto Escondido | Flux");
    });

    it.each(["en", "es"] as const)(
      "keeps the %s title under 60 characters, with a description",
      async (locale) => {
        const metadata = await generateMetadata(params(locale));
        expect(metadata.title).toBe(dicts[locale].schedule.seoTitle);
        expect(String(metadata.title).length).toBeLessThan(60);
        expect(metadata.description).toBe(dicts[locale].schedule.description);
      },
    );

    it.each(["en", "es"] as const)(
      "points the %s page to itself as canonical, and to both languages",
      async (locale) => {
        const metadata = await generateMetadata(params(locale));
        expect(metadata.alternates?.canonical).toBe(
          `${siteUrl}/${locale}/schedule`,
        );
        expect(metadata.alternates?.languages).toEqual({
          en: `${siteUrl}/en/schedule`,
          es: `${siteUrl}/es/schedule`,
          "x-default": `${siteUrl}/en/schedule`,
        });
      },
    );

    it("is 'not found' for a language the site doesn't have", async () => {
      await expect(generateMetadata(params("fr"))).rejects.toMatchObject(
        notFoundError,
      );
    });
  });
});
