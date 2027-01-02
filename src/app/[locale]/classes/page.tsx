// Classes page (/en/classes, /es/classes, FLU-118), from Kanami's mock-up
// (FLU-117, docs/design/flux-classes-mockup.html). Top to bottom:
//   1. A small "Classes" label and a sand line, the page's title (the only
//      h1) with the intro beside it on desktop, then "Choose your class": a
//      card per class that opens (ClassPicker)
//   2. A section per class, photos on alternating sides (ClassDetails)
//   3. "Which class is right for you?" (ClassMatch)
//   4. The "Visiting Puerto Escondido? Drop-ins welcome." banner, the same
//      CallToAction as the Home page
// The title, intro and classes are written in Sanity (FLU-119); the labels
// come from the dictionary (classesPage).
// - An unknown language, or no classesPage entry published yet: "page not
//   found", so nobody sees an empty page.
// - The tab title and search details: generateMetadata (src/lib/seo.ts).
// - The Header links here (Classes), and so do the Home page's class cards.
// Tests: page.test.tsx
// Docs: node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/page.md
//       node_modules/next/dist/docs/01-app/03-api-reference/04-functions/generate-metadata.md

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CallToAction } from "@/components/sections/CallToAction";
import { ClassDetails } from "@/components/sections/ClassDetails";
import { ClassMatch } from "@/components/sections/ClassMatch";
import { ClassPicker } from "@/components/sections/ClassPicker";
import { Heading } from "@/components/ui/Heading";
import { Section } from "@/components/ui/Section";
import { classSlug } from "@/lib/classSlug";
import { getDictionary } from "@/lib/i18n";
import { getClassesPage } from "@/lib/sanity/classesPage";
import { pageMetadata } from "@/lib/seo";
import { bookingLinks, studio } from "@/lib/site";

// params: { locale: "en" | "es" } from the URL. A Promise since Next.js 16.
type ClassesPageProps = {
  params: Promise<{ locale: string }>;
};

// The dictionary and the Sanity content for this language, or "page not found".
async function loadPage(params: ClassesPageProps["params"]) {
  const { locale } = await params;
  const dict = await getDictionary(locale);
  if (!dict) notFound(); // /fr/classes
  const content = await getClassesPage(locale);
  if (!content) notFound(); // not published in the Studio yet
  return { locale, dict, content };
}

// The page's <head>: the tab title ("Sanity title | Flux Fitness Studio"),
// description, canonical and hreflang links, built like the other pages'.
// (getClassesPage is cached, so asking again doesn't ask Sanity twice.)
export async function generateMetadata({
  params,
}: ClassesPageProps): Promise<Metadata> {
  const { locale, dict, content } = await loadPage(params);
  return pageMetadata(locale, dict, {
    path: "/classes",
    title: `${content.title} | ${studio.name}`,
    description: dict.classesPage.description,
  });
}

export default async function ClassesPage({ params }: ClassesPageProps) {
  const { locale, dict, content } = await loadPage(params);
  const text = dict.classesPage;
  // Our own Schedule and Pricing pages (FLU-142/144): Fitco only opens from
  // there, for the booking or purchase itself.
  const { schedule: scheduleHref, pricing: pricesHref } = bookingLinks(locale);
  // The class sections on this page: ClassMatch only shows rows for these.
  const sectionSlugs = content.classes.map((item) => classSlug(item.name));
  // A sand line between sections, inside the 1200px column (the same gutters
  // and max-w-content as Section), like the top line.
  const line = (
    <div aria-hidden="true" className="px-gutter md:px-gutter-lg">
      <div className="mx-auto h-px max-w-content bg-brand-sand" />
    </div>
  );
  return (
    // pt-16 md:pt-20: the fixed Header's height, so the title never sits
    // under it (like TextPage).
    <main className="pt-16 md:pt-20">
      <Section>
        <div className="flex flex-col gap-section md:gap-section-lg">
          <div>
            <p className="text-label font-bold tracking-label uppercase md:text-label-lg">
              {dict.classes.label}
            </p>
            <div
              aria-hidden="true"
              className="mt-5 mb-8 h-px bg-brand-sand md:mb-12"
            />
            {/* Phones: the title, then the intro. Desktop: side by side
                (7 parts to 5), lined up at the bottom. */}
            <div className="grid grid-cols-1 items-end gap-5 md:grid-cols-[7fr_5fr] md:gap-16">
              <Heading level={1}>{content.title}</Heading>
              <p>{content.intro}</p>
            </div>
          </div>
          <ClassPicker
            classes={content.classes}
            labels={{ title: text.choose, seeMore: text.seeMore }}
          />
        </div>
      </Section>
      <ClassDetails
        classes={content.classes}
        labels={{
          whoFor: text.whoFor,
          book: text.book,
          minutes: text.minutes,
        }}
        bookHref={scheduleHref}
      />
      {line}
      <ClassMatch
        title={text.match.title}
        rows={text.match.rows}
        pack={text.match.pack}
        sectionSlugs={sectionSlugs}
        pricesHref={pricesHref}
      />
      <CallToAction
        dict={dict.callToAction}
        scheduleHref={scheduleHref}
        pricesHref={pricesHref}
      />
    </main>
  );
}
