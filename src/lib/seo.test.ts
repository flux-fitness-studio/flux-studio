import { describe, expect, it } from "vitest";
import en from "@/dictionaries/en.json";
import es from "@/dictionaries/es.json";
import { pageMetadata, studioJsonLd, toJsonLdHtml } from "./seo";
import { siteUrl } from "./site";

describe("pageMetadata", () => {
  it("uses the title and description for the page's language", () => {
    const metadata = pageMetadata("es", es);
    expect(metadata.title).toBe(es.meta.title);
    expect(metadata.description).toBe(es.meta.description);
  });

  it("points to itself as canonical and to both languages (hreflang)", () => {
    const metadata = pageMetadata("es", es);
    expect(metadata.alternates?.canonical).toBe(`${siteUrl}/es`);
    expect(metadata.alternates?.languages).toEqual({
      en: `${siteUrl}/en`,
      es: `${siteUrl}/es`,
      "x-default": `${siteUrl}/en`,
    });
  });

  it("gives shared links a title, description, locale and picture (Open Graph)", () => {
    const metadata = pageMetadata("en", en);
    expect(metadata.openGraph).toMatchObject({
      title: en.meta.title,
      description: en.meta.description,
      url: `${siteUrl}/en`,
      locale: "en_US",
      alternateLocale: ["es_MX"],
      type: "website",
    });
    expect(metadata.openGraph?.images).toEqual([
      expect.objectContaining({
        url: `${siteUrl}/images/og-image.jpg`,
        alt: en.hero.imageAlt,
      }),
    ]);
  });
});

describe("studioJsonLd", () => {
  it("describes the studio as an ExerciseGym with its address, phone and hours", () => {
    const data = studioJsonLd("es", es);
    expect(data).toMatchObject({
      "@context": "https://schema.org",
      "@type": "ExerciseGym",
      name: "Flux Fitness Studio",
      alternateName: "Cleta",
      url: `${siteUrl}/es`,
      description: es.meta.description,
      telephone: "+52 954 127 3792",
      address: {
        "@type": "PostalAddress",
        addressLocality: "Puerto Escondido",
        postalCode: "70934",
        addressCountry: "MX",
      },
      geo: { "@type": "GeoCoordinates" },
    });
    expect(data.openingHoursSpecification).toHaveLength(3);
  });

  it("links the studio's other profiles, so search engines know they're the same business", () => {
    const data = studioJsonLd("en", en);
    expect(data.sameAs).toEqual(["https://www.instagram.com/fluxstudio.mx/"]);
  });
});

describe("toJsonLdHtml", () => {
  it("escapes < so text can't close the script tag", () => {
    const html = toJsonLdHtml({ name: "</script><script>alert(1)</script>" });
    expect(html).not.toContain("<");
    expect(JSON.parse(html)).toEqual({
      name: "</script><script>alert(1)</script>",
    });
  });
});
