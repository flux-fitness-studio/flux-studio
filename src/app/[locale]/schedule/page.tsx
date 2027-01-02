// Schedule page (/en/schedule, /es/schedule, FLU-142): Flux's weekly classes
// in Flux's design, so "Book a class" no longer drops visitors straight onto
// Fitco. Top to bottom:
//   1. A small "Schedule" label and a sand line, the title (the only h1) with
//      the intro beside it on desktop (like the Pricing page)
//   2. A note at body size: booking opens on Fitco (FLU-143), above the list
//   3. The day picker and that day's classes (WeekSchedule), each with a
//      "Book on Fitco" button
// Two layers of data:
// - The weekly timetable from Sanity (getWeeklySchedule, FLU-145): the same
//   every week, cached, so it's in the page's first HTML and always works
// - This week's coach names from Fitco (getFitcoWeek, FLU-146). Fitco's
//   call reads the current time, so with Cache Components it waits for a
//   real visit (connection()) and streams in afterwards: WeekSchedule reads
//   the promise inside Suspense. If Fitco doesn't answer (null), the classes
//   show without coaches.
// - Book opens Fitco in the SAME tab (FLU-143)
// - Timetable not published yet: the title, the intro and a "See the schedule
//   on Fitco" button, instead of an empty page
// - An unknown language: "page not found"
// Tests: page.test.tsx
// Docs: node_modules/next/dist/docs/01-app/01-getting-started/08-caching.md ("Random values and timestamps")
//       node_modules/next/dist/docs/01-app/01-getting-started/06-fetching-data.md (streaming a promise to use())
//       node_modules/next/dist/docs/01-app/03-api-reference/04-functions/connection.md

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { WeekSchedule } from "@/components/sections/WeekSchedule";
import { Button } from "@/components/ui/Button";
import { Heading } from "@/components/ui/Heading";
import { Section } from "@/components/ui/Section";
import { getFitcoWeek } from "@/lib/fitco";
import { getDictionary } from "@/lib/i18n";
import { getWeeklySchedule } from "@/lib/sanity/schedule";
import { pageMetadata } from "@/lib/seo";
import { bookingPaths, fitcoScheduleUrl } from "@/lib/site";

// params: { locale: "en" | "es" } from the URL. A Promise since Next.js 16.
type SchedulePageProps = {
  params: Promise<{ locale: string }>;
};

// The dictionary for this language, or "page not found" (/fr/schedule).
async function loadDictionary(params: SchedulePageProps["params"]) {
  const { locale } = await params;
  const dict = await getDictionary(locale);
  if (!dict) notFound();
  return { locale, dict };
}

// The page's <head>: the keyword title, the description, and the canonical
// and hreflang links (src/lib/seo.ts).
export async function generateMetadata({
  params,
}: SchedulePageProps): Promise<Metadata> {
  const { locale, dict } = await loadDictionary(params);
  return pageMetadata(locale, dict, {
    path: bookingPaths.schedule,
    title: dict.schedule.seoTitle,
    description: dict.schedule.description,
  });
}

// This week's coaches, asked for only when someone visits (not while the
// page is built). Never throws: null when Fitco doesn't answer.
async function coachesThisWeek() {
  await connection();
  return getFitcoWeek();
}

export default async function SchedulePage({ params }: SchedulePageProps) {
  const { locale, dict } = await loadDictionary(params);
  const labels = dict.schedule;
  // null until the timetable is published in the Studio.
  const classes = await getWeeklySchedule(locale);
  // Body text size, above the list or button, so it's read before Book/Buy.
  const note = <p>{labels.fitcoNote}</p>;

  return (
    // pt-16 md:pt-20: the fixed Header's height, so the title never sits
    // under it (like the Pricing page).
    <main className="pt-16 md:pt-20">
      <Section>
        <div className="flex flex-col gap-section md:gap-section-lg">
          <div>
            <p className="text-label font-bold tracking-label uppercase md:text-label-lg">
              {labels.label}
            </p>
            <div
              aria-hidden="true"
              className="mt-5 mb-8 h-px bg-brand-sand md:mb-12"
            />
            {/* Phones: the title, then the intro. Desktop: side by side
                (7 parts to 5), lined up at the bottom. */}
            <div className="grid grid-cols-1 items-end gap-5 md:grid-cols-[7fr_5fr] md:gap-16">
              <Heading level={1}>{labels.title}</Heading>
              <p>{labels.intro}</p>
            </div>
          </div>
          {classes ? (
            <div className="flex flex-col gap-6">
              {note}
              {/* Not awaited: the promise streams to WeekSchedule, which
                  shows the classes now and the coaches when Fitco answers. */}
              <WeekSchedule
                classes={classes}
                coaches={coachesThisWeek()}
                labels={labels}
                locale={locale}
              />
            </div>
          ) : (
            <div className="flex flex-col items-start gap-4">
              {note}
              <Button href={fitcoScheduleUrl} newTab={false}>
                {labels.seeSchedule}
              </Button>
            </div>
          )}
        </div>
      </Section>
    </main>
  );
}
