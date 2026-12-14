// The landing page (/en and /es). It stacks the sections from
// src/components/sections/ in this order:
//   1. Hero  2. Video  3. About  4. Classes  5. Coaches  6. FAQ  7. Call to action
// Keep this file thin: each section's UI lives in its own component.
// Each section gets its fixed text from the dictionary for the current language,
// and the owner's content from Sanity (src/lib/sanity/).
//
// Docs: node_modules/next/dist/docs/01-app/01-getting-started/03-layouts-and-pages.md

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FloatingButton } from "@/components/layout/FloatingButton";
import { About } from "@/components/sections/About";
import { Classes } from "@/components/sections/Classes";
import { Coaches } from "@/components/sections/Coaches";
import { Faq } from "@/components/sections/Faq";
import { Hero } from "@/components/sections/Hero";
import { Video } from "@/components/sections/Video";
import { getDictionary } from "@/lib/i18n";
import { getAbout } from "@/lib/sanity/about";
import { getClasses } from "@/lib/sanity/classes";
import { getCoaches } from "@/lib/sanity/coaches";
import { getFaq } from "@/lib/sanity/faq";
import { getStudioDetails } from "@/lib/sanity/studioDetails";
import { pageMetadata, studioJsonLd, toJsonLdHtml } from "@/lib/seo";
import { fitcoScheduleUrl } from "@/lib/site";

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
  // The owner's content, from Sanity. Promise.all asks for all of it at once
  // instead of one after the other.
  const [about, details, classes, coaches, faq] = await Promise.all([
    getAbout(locale),
    getStudioDetails(locale),
    getClasses(locale),
    getCoaches(locale),
    getFaq(locale),
  ]);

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
      <Hero
        dict={dict.hero}
        image={{
          src: "/images/hero-dumbbell-plank.webp",
          alt: dict.hero.imageAlt,
        }}
      />
      <FloatingButton href={fitcoScheduleUrl} label={dict.hero.cta} />
      <Video
        src="/videos/landing-class.mp4"
        poster="/images/landing-class-poster.webp"
        labels={{ pause: dict.motion.pauseVideo, play: dict.motion.playVideo }}
      />
      {/* No About entry published yet (null): leave the section out. No
          Studio details yet: About leaves out Visit us. */}
      {about && <About dict={dict.about} content={about} details={details} />}
      {/* No Classes heading published yet (null): leave the section out. */}
      {classes && <Classes content={classes} pauseLabels={sliderLabels} />}
      {/* No Coaches heading published yet (null): leave the section out. */}
      {coaches && <Coaches content={coaches} pauseLabels={sliderLabels} />}
      <Faq dict={dict.faq} items={faq} />
    </main>
  );
}
