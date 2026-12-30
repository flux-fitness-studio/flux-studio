// SEO: the information search engines and AI tools read about each page.
// Visitors never see it; it goes in the page's <head> or in a hidden script.
// - pageMetadata: title, description, links between /en and /es (hreflang),
//   and the preview shown when someone shares the link (Open Graph). For the
//   home page by default; other pages (like /privacy, FLU-73) pass their own
//   path, title and description, and can pass their own picture for shared
//   links (FLU-137: Wellness, Coaches). Without one, a shared link shows the
//   Home page's hero (public/images/og-image.jpg).
// - studioJsonLd: facts about the studio (address, phone, hours) in the
//   schema.org format (JSON-LD), so Google and AI answers can quote them. The
//   phone, address and hours come from Sanity (getStudioDetails), the same
//   ones Visit us shows; the rest from src/lib/site.ts
// Docs: node_modules/next/dist/docs/01-app/03-api-reference/04-functions/generate-metadata.md
//       node_modules/next/dist/docs/01-app/02-guides/json-ld.md
import type { Metadata } from "next";
import type { Dictionary } from "./i18n";
import type { StudioDetails } from "./sanity/studioDetails";
import { siteUrl, studio } from "./site";

// The same page in each language. x-default is the one to show people whose
// language is neither (English, like the "/" redirect in src/proxy.ts).
// path: "" for the home page, "/privacy" for the Privacy page.
function languagesFor(path: string) {
  return {
    en: `${siteUrl}/en${path}`,
    es: `${siteUrl}/es${path}`,
    "x-default": `${siteUrl}/en${path}`,
  };
}

// Open Graph writes languages with a region: English (US), Spanish (Mexico).
const ogLocales: Record<string, string> = { en: "en_US", es: "es_MX" };

// A page other than the home page: where it is, and its own text.
type OtherPage = {
  path: string; // after the language, e.g. "/privacy"
  title: string;
  description: string;
  // The picture for shared links: 1200 × 630 (sharePhotoUrl, image.ts),
  // with its alt text in the page's language.
  image?: { url: string; alt: string };
};

// page: leave it out for the home page (dict.meta's title and description).
export function pageMetadata(
  locale: string,
  dict: Dictionary,
  page: OtherPage = { path: "", ...dict.meta },
): Metadata {
  const { path, title, description, image } = page;
  const url = `${siteUrl}/${locale}${path}`;
  return {
    title,
    description,
    alternates: { canonical: url, languages: languagesFor(path) },
    openGraph: {
      title,
      description,
      url,
      siteName: studio.name,
      locale: ogLocales[locale],
      alternateLocale: Object.keys(ogLocales)
        .filter((other) => other !== locale)
        .map((other) => ogLocales[other]),
      type: "website",
      images: [
        {
          url: image?.url ?? `${siteUrl}/images/og-image.jpg`,
          width: 1200,
          height: 630,
          alt: image?.alt ?? dict.hero.imageAlt,
        },
      ],
    },
  };
}

// The facts that come from the Studio details entry in Sanity.
function detailsJsonLd(details: StudioDetails) {
  return {
    telephone: details.phone,
    address: {
      "@type": "PostalAddress",
      streetAddress: details.address.street,
      addressLocality: details.address.city,
      addressRegion: details.address.region,
      postalCode: details.address.postalCode,
      addressCountry: studio.country,
    },
    openingHoursSpecification: details.hours.map((hours) => ({
      "@type": "OpeningHoursSpecification",
      dayOfWeek: hours.days,
      opens: hours.opens,
      closes: hours.closes,
    })),
  };
}

// ExerciseGym: schema.org's type for a fitness studio.
// details null: the Studio details entry isn't published yet, so the phone,
// address and hours are left out rather than guessed.
export function studioJsonLd(
  locale: string,
  dict: Dictionary,
  details: StudioDetails | null,
) {
  return {
    "@context": "https://schema.org",
    "@type": "ExerciseGym",
    name: studio.name,
    // Another name the studio is known by, so a search for it finds Flux.
    alternateName: studio.formerName,
    url: `${siteUrl}/${locale}`,
    description: dict.meta.description,
    image: `${siteUrl}/images/og-image.jpg`,
    geo: {
      "@type": "GeoCoordinates",
      latitude: studio.geo.latitude,
      longitude: studio.geo.longitude,
    },
    hasMap: studio.googleMapsUrl,
    // The studio's profiles on other sites. Add more here (TripAdvisor, Wellhub)
    // once they exist.
    sameAs: [studio.instagramUrl],
    ...(details && detailsJsonLd(details)),
  };
}

// Turns the data into text for a <script type="application/ld+json"> tag.
// "<" becomes <, so no text can close the tag early and run code there
// (the Next.js docs recommend this). JSON readers still see a normal "<".
export function toJsonLdHtml(data: object): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
