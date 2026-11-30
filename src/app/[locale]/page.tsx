// The landing page (/en and /es). It stacks the sections from
// src/components/sections/ in this order:
//   1. Hero  2. Video  3. About  4. Classes  5. Coaches  6. FAQ  7. Call to action
// Keep this file thin: each section's UI lives in its own component.
// Each section gets its text from the dictionary for the current language.
//
// Docs: node_modules/next/dist/docs/01-app/01-getting-started/03-layouts-and-pages.md

import { notFound } from "next/navigation";
import { FloatingButton } from "@/components/layout/FloatingButton";
import { Hero } from "@/components/sections/Hero";
import { Video } from "@/components/sections/Video";
import { getDictionary } from "@/lib/i18n";
import { fitcoScheduleUrl } from "@/lib/site";

// params: the variable parts of the URL. The folder is named [locale], so for
// /es Next.js passes { locale: "es" }. Since Next.js 16 it's a Promise (a value
// that arrives a moment later), so the page is async and has to await it.
type HomePageProps = {
  params: Promise<{ locale: string }>;
};

export default async function HomePage({ params }: HomePageProps) {
  const { locale } = await params; // "en" or "es", from the URL
  const dict = await getDictionary(locale); // the text for that language
  if (!dict) notFound(); // /fr → "page not found"

  return (
    <main>
      <Hero
        dict={dict.hero}
        image={{
          src: "/images/hero-dumbbell-plank.webp",
          alt: dict.hero.imageAlt,
        }}
      />
      <FloatingButton href={fitcoScheduleUrl} label={dict.hero.cta} />
      <Video
        dict={dict.video}
        src="/videos/landing-class.mp4"
        poster="/images/landing-class-poster.webp"
      />
    </main>
  );
}
