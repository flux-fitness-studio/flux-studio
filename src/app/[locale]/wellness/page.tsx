// Wellness page (/en/wellness, /es/wellness, FLU-130): Feral Flow Holistic,
// Charlotte's natural beauty and wellness business inside Flux. Built from
// the FLU-130 mock-up, in the Classes page's look (Flux black and white,
// fonts, buttons, spacing). Top to bottom:
//   1. The hero: label, heading (the only h1), intro, "Inside Flux Studio,
//      La Punta", Book a treatment and WhatsApp Feral Flow, the photo
//      (WellnessHero)
//   2. The Feral Flow strip: her logo and quote on sand (FeralFlowStrip)
//   3. A section per treatment, photos on alternating sides, with a sand
//      line between them (none under the strip) (WellnessTreatments)
//   4. The closing: a sand line, then a heading, a line, and Book a
//      treatment and WhatsApp Feral Flow, centred
// Everything comes from the wellnessPage entry in Sanity (FLU-129); the
// labels come from the dictionary (wellnessPage).
// - /feral-flow, /en/feral-flow and /es/feral-flow lead here (next.config.ts)
// - An unknown language, or no Wellness entry published yet: "page not
//   found". The Header only shows Wellness once it's published, so no link
//   leads there.
// - The tab title and description are the Google fields typed in Sanity, as
//   they are (no "| Flux Fitness Studio": they're written for Google, about
//   60 characters already)
// - Motion (Kanami's "Wellness with motion" board, approved 12-30): the
//   treatments fade up as they're scrolled to, and their photos zoom
//   slightly on hover (WellnessTreatments). Not the hero or the closing.
// Tests: page.test.tsx
// Docs: node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/page.md
//       node_modules/next/dist/docs/01-app/03-api-reference/04-functions/generate-metadata.md

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FeralFlowStrip } from "@/components/sections/FeralFlowStrip";
import { WellnessHero } from "@/components/sections/WellnessHero";
import { WellnessTreatments } from "@/components/sections/WellnessTreatments";
import { Button } from "@/components/ui/Button";
import { Heading } from "@/components/ui/Heading";
import { Section } from "@/components/ui/Section";
import { getDictionary } from "@/lib/i18n";
import { keepNames } from "@/lib/keepNames";
import { getWellnessPage } from "@/lib/sanity/wellnessPage";
import { pageMetadata } from "@/lib/seo";

// params: { locale: "en" | "es" } from the URL. A Promise since Next.js 16.
type WellnessPageProps = {
  params: Promise<{ locale: string }>;
};

// The dictionary and the Sanity content for this language, or "page not found".
async function loadPage(params: WellnessPageProps["params"]) {
  const { locale } = await params;
  const dict = await getDictionary(locale);
  if (!dict) notFound(); // /fr/wellness
  const content = await getWellnessPage(locale);
  if (!content) notFound(); // not published in the Studio yet
  return { locale, dict, content };
}

// The page's <head>: the Google title and description from Sanity, with the
// canonical and hreflang links, built like the other pages'.
// (getWellnessPage is cached, so asking again doesn't ask Sanity twice.)
export async function generateMetadata({
  params,
}: WellnessPageProps): Promise<Metadata> {
  const { locale, dict, content } = await loadPage(params);
  return pageMetadata(locale, dict, {
    path: "/wellness",
    title: content.seoTitle,
    description: content.seoDescription,
    // Shared links show the hero photo (FLU-137).
    image: { url: content.shareImage.src, alt: content.shareImage.alt },
  });
}

export default async function WellnessPage({ params }: WellnessPageProps) {
  const { dict, content } = await loadPage(params);
  const text = dict.wellnessPage;
  const book = { href: content.freshaUrl, label: text.book };
  const whatsapp = { href: content.whatsappUrl, label: text.whatsappFeralFlow };
  return (
    // pt-16 md:pt-20: the fixed Header's height, so the hero never sits
    // under it (like the Classes page).
    <main className="pt-16 md:pt-20">
      <WellnessHero
        eyebrow={text.eyebrow}
        location={text.location}
        title={content.title}
        intro={content.intro}
        photo={content.heroPhoto}
        book={book}
        whatsapp={whatsapp}
      />
      <FeralFlowStrip quote={content.quote} logoAlt={text.logoAlt} />
      <WellnessTreatments
        treatments={content.treatments}
        freshaUrl={content.freshaUrl}
        labels={{
          book: text.book,
          bookFacial: text.bookFacial,
          bookBrows: text.bookBrows,
          whatsappSynergy: text.whatsappSynergy,
          instagram: text.instagram,
        }}
      />
      {/* A sand line inside the 1200px column, like the ones between
          treatments. */}
      <div aria-hidden="true" className="px-gutter md:px-gutter-lg">
        <div className="mx-auto h-px max-w-content bg-brand-sand" />
      </div>
      <Section>
        <div className="flex flex-col items-center gap-5 text-center md:gap-6">
          <Heading>{keepNames(content.closingTitle)}</Heading>
          <p>{keepNames(content.closingText)}</p>
          <div className="mt-2 flex flex-wrap justify-center gap-3">
            <Button href={book.href}>{book.label}</Button>
            <Button href={whatsapp.href} variant="secondary">
              <span>{keepNames(whatsapp.label)}</span>
            </Button>
          </div>
        </div>
      </Section>
    </main>
  );
}
