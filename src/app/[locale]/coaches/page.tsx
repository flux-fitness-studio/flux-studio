// Coaches page (/en/coaches, /es/coaches, FLU-127), from Kanami's mock-up
// (attached to FLU-127 in Linear). Top to bottom:
//   1. The page's title (the only h1) and intro
//   2. Filter buttons (All + each class), the coach cards, and the pop-up a
//      card opens (CoachDirectory, CoachDialog)
//   3. "Found your coach? Book a class with them." and View schedule
// The title, intro and coaches (with their bios) are written in Sanity
// (FLU-126); the labels come from the dictionary (coachesPage).
// - An unknown language, or no coachesPage entry published yet: "page not
//   found", so nobody sees an empty page or placeholder text.
// - The tab title and search details: generateMetadata (src/lib/seo.ts).
// - The Header links here (Coaches).
// - Listed in sitemap.ts (since FLU-126 published the page).
// Tests: page.test.tsx
// Docs: node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/page.md
//       node_modules/next/dist/docs/01-app/03-api-reference/04-functions/generate-metadata.md

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CoachDirectory } from "@/components/sections/CoachDirectory";
import { Button } from "@/components/ui/Button";
import { Heading } from "@/components/ui/Heading";
import { getDictionary } from "@/lib/i18n";
import { getCoachesPage } from "@/lib/sanity/coachesPage";
import { pageMetadata } from "@/lib/seo";
import { fitcoScheduleUrl, studio } from "@/lib/site";

// params: { locale: "en" | "es" } from the URL. A Promise since Next.js 16.
type CoachesPageProps = {
  params: Promise<{ locale: string }>;
};

// The dictionary and the Sanity content for this language, or "page not found".
async function loadPage(params: CoachesPageProps["params"]) {
  const { locale } = await params;
  const dict = await getDictionary(locale);
  if (!dict) notFound(); // /fr/coaches
  const content = await getCoachesPage(locale);
  if (!content) notFound(); // not published in the Studio yet (FLU-126)
  return { locale, dict, content };
}

// The page's <head>: the tab title ("Sanity title | Flux Fitness Studio"),
// description, canonical and hreflang links, built like the other pages'.
// (getCoachesPage is cached, so asking again doesn't ask Sanity twice.)
export async function generateMetadata({
  params,
}: CoachesPageProps): Promise<Metadata> {
  const { locale, dict, content } = await loadPage(params);
  return pageMetadata(locale, dict, {
    path: "/coaches",
    title: `${content.title} | ${studio.name}`,
    description: dict.coachesPage.description,
    // Shared links show the first coach (FLU-137), or the Home page's hero
    // if no coach is ready.
    ...(content.shareImage
      ? {
          image: {
            url: content.shareImage.src,
            alt: content.shareImage.alt,
          },
        }
      : {}),
  });
}

export default async function CoachesPage({ params }: CoachesPageProps) {
  const { dict, content } = await loadPage(params);
  const text = dict.coachesPage;
  // The filter buttons: the three classes in the site's usual order (the
  // "Which class is right for you?" rows, the same in both languages), only
  // those at least one coach teaches, so a filter never shows an empty grid.
  const classNames = dict.classesPage.match.rows
    .map((row) => row.name)
    .filter((name) =>
      content.coaches.some((coach) => coach.classes.includes(name)),
    );
  return (
    // pt-16 md:pt-20: the fixed Header's height, so the title never sits
    // under it (like the Classes page).
    <main className="pt-16 md:pt-20">
      {/* Like Section (the same 1200px column and side margins), with the
          mock-up's deeper bottom: 72px on phones, 144px on desktop. */}
      <section className="px-gutter pt-section pb-18 md:px-gutter-lg md:pt-section-lg md:pb-36">
        <div className="mx-auto max-w-content">
          <Heading level={1}>{content.title}</Heading>
          {/* whitespace-pre-line: keeps the line breaks typed in Sanity. */}
          <p className="mt-6 max-w-[680px] whitespace-pre-line">
            {content.intro}
          </p>
          <CoachDirectory
            coaches={content.coaches}
            classNames={classNames}
            labels={{
              filter: text.filterLabel,
              all: text.all,
              list: text.listLabel,
              teaches: text.teaches,
              close: text.close,
              schedule: dict.callToAction.schedule,
              headCoach: dict.coaches.headCoach,
            }}
          />
          {/* Under the grid: a sand line, then the nudge to book. */}
          <div className="mt-24 flex flex-wrap items-center justify-between gap-6 border-t border-brand-sand/90 pt-12">
            <p className="font-heading text-[22px] leading-[1.15] md:text-[30px]">
              {text.found}
            </p>
            <Button href={fitcoScheduleUrl}>
              {dict.callToAction.schedule}
            </Button>
          </div>
        </div>
      </section>
    </main>
  );
}
