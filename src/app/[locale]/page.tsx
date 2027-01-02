// The landing page (/en and /es). It stacks the sections from
// src/components/sections/ in this order:
//   1. Hero (the class video and motto, then the intro)  2. About  3. Classes
//   4. Coaches  5. FAQ  6. Call to action (Visit us, with the map, at the top
//   of 6 since 01-02)
// Keep this file thin: each section's UI lives in its own component.
// Each section gets its fixed text from the dictionary for the current language,
// and the owner's content from Sanity (src/lib/sanity/).
//
// Docs: node_modules/next/dist/docs/01-app/01-getting-started/03-layouts-and-pages.md

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { About } from "@/components/sections/About";
import { CallToAction } from "@/components/sections/CallToAction";
import { Classes } from "@/components/sections/Classes";
import { Coaches } from "@/components/sections/Coaches";
import { Faq } from "@/components/sections/Faq";
import { Hero } from "@/components/sections/Hero";
import { classSlug } from "@/lib/classSlug";
import { getDictionary } from "@/lib/i18n";
import { getAbout } from "@/lib/sanity/about";
import { getClasses } from "@/lib/sanity/classes";
import { getClassesPage } from "@/lib/sanity/classesPage";
import { getCoaches } from "@/lib/sanity/coaches";
import { getCoachesPage } from "@/lib/sanity/coachesPage";
import { getFaq } from "@/lib/sanity/faq";
import { getHeroSection } from "@/lib/sanity/heroSection";
import { getStudioDetails } from "@/lib/sanity/studioDetails";
import { pageMetadata, studioJsonLd, toJsonLdHtml } from "@/lib/seo";
import { bookingLinks } from "@/lib/site";

// params: the variable parts of the URL. The folder is named [locale], so for
// /es Next.js passes { locale: "es" }. Since Next.js 16 it's a Promise (a value
// that arrives a moment later), so the page is async and has to await it.
type HomePageProps = {
  params: Promise<{ locale: string }>;
};

// The page's <head>: title, description, hreflang and share preview
// (src/lib/seo.ts). Next.js calls this by its name and adds the tags itself.
export async function generateMetadata({
  params,
}: HomePageProps): Promise<Metadata> {
  const { locale } = await params;
  const dict = await getDictionary(locale);
  if (!dict) notFound();
  return pageMetadata(locale, dict);
}

export default async function HomePage({ params }: HomePageProps) {
  const { locale } = await params; // "en" or "es", from the URL
  const dict = await getDictionary(locale); // the text for that language
  if (!dict) notFound(); // /fr → "page not found"
  // The Hero's and closing band's buttons: our own Schedule and Pricing
  // pages (FLU-142/144), in the same tab. Fitco only opens from there.
  const { schedule: scheduleHref, pricing: pricesHref } = bookingLinks(locale);
  // The owner's content, from Sanity. Promise.all asks for all of it at once
  // instead of one after the other.
  const [
    hero,
    about,
    details,
    classes,
    classesPage,
    coaches,
    coachesPage,
    faq,
  ] = await Promise.all([
    getHeroSection(locale),
    getAbout(locale),
    getStudioDetails(locale),
    getClasses(locale),
    getClassesPage(locale),
    getCoaches(locale),
    getCoachesPage(locale),
    getFaq(locale),
  ]);

  // The classes with a section on the Classes page (FLU-118): only their
  // cards link there. None while that page isn't published.
  const classSections =
    classesPage?.classes.map((item) => classSlug(item.name)) ?? [];

  // "Explore all classes" and "Meet the coaches" (FLU-128): only once the
  // page they open is published, so they never lead to "page not found".
  const classesLink = classesPage
    ? { href: `/${locale}/classes`, label: dict.classes.exploreAll }
    : undefined;
  const coachesLink = coachesPage
    ? { href: `/${locale}/coaches`, label: dict.coaches.meetAll }
    : undefined;

  // The tiny pause buttons' labels (FLU-71), in the page's language.
  const sliderLabels = {
    pause: dict.motion.pauseSlider,
    play: dict.motion.playSlider,
  };

  return (
    <main>
      {/* The studio's facts for Google and AI search (JSON-LD). Hidden from
          visitors. A plain <script>, not next/script: it's data, not code. */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: toJsonLdHtml(studioJsonLd(locale, dict, details)),
        }}
      />
      {/* The hero's words from Sanity, or the same words from the
          dictionary while that isn't published (FLU-141). */}
      <Hero
        text={hero ?? dict.hero}
        video={{
          src: "/videos/landing-class.mp4",
          poster: "/images/landing-class-poster.webp",
          labels: {
            pause: dict.motion.pauseVideo,
            play: dict.motion.playVideo,
          },
        }}
        bookHref={scheduleHref}
        pricesHref={pricesHref}
      />
      {/* No About entry published yet (null): leave the section out. */}
      {about && <About dict={dict.about} content={about} />}
      {/* No Classes heading published yet (null): leave the section out. */}
      {classes && (
        <Classes
          content={classes}
          locale={locale}
          sectionSlugs={classSections}
          pauseLabels={sliderLabels}
          link={classesLink}
        />
      )}
      {/* No Coaches heading published yet (null): leave the section out. */}
      {coaches && (
        <Coaches
          content={coaches}
          pauseLabels={sliderLabels}
          link={coachesLink}
          headCoachLabel={dict.coaches.headCoach}
        />
      )}
      <Faq dict={dict.faq} items={faq} />
      {/* Visit us (the map) opens the closing Call to Action. No Studio
          details published yet (null): the band alone. */}
      <CallToAction
        dict={dict.callToAction}
        scheduleHref={scheduleHref}
        pricesHref={pricesHref}
        visitUs={details ? { dict: dict.about, details } : undefined}
      />
    </main>
  );
}
