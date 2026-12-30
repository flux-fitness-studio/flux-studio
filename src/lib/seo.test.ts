import { describe, expect, it } from "vitest";
import en from "@/dictionaries/en.json";
import es from "@/dictionaries/es.json";
import { pageMetadata, studioJsonLd, toJsonLdHtml } from "./seo";
import { siteUrl } from "./site";

// The Studio details from Sanity (getStudioDetails).
const details = {
  phone: "+52 954 127 3792",
  address: {
    street: "Justo Salvador Maldonado Salvador 186, La Punta",
    city: "Puerto Escondido",
    region: "Oaxaca",
    postalCode: "70934",
  },
  hoursLines: ["Lun–Vie · 6:30–11:30", "Sáb, Dom · 8:30–12:30"],
  hours: [
    {
      days: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
      opens: "06:30",
      closes: "11:30",
    },
    { days: ["Saturday", "Sunday"], opens: "08:30", closes: "12:30" },
  ],
};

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

// Other pages (like /en/privacy, FLU-73): the same metadata, with the page's
// own path, title and description. The home page's stays as above.
describe("pageMetadata for another page", () => {
  const page = {
    path: "/privacy",
    title: "TEST PAGE TITLE",
    description: "TEST PAGE DESCRIPTION",
  };

  it("uses the page's own title and description", () => {
    const metadata = pageMetadata("es", es, page);
    expect(metadata.title).toBe("TEST PAGE TITLE");
    expect(metadata.description).toBe("TEST PAGE DESCRIPTION");
  });

  it("points to the page itself as canonical, and to the page in both languages", () => {
    const metadata = pageMetadata("es", es, page);
    expect(metadata.alternates?.canonical).toBe(`${siteUrl}/es/privacy`);
    expect(metadata.alternates?.languages).toEqual({
      en: `${siteUrl}/en/privacy`,
      es: `${siteUrl}/es/privacy`,
      "x-default": `${siteUrl}/en/privacy`,
    });
  });

  it("shares the page's own title, description and address (Open Graph)", () => {
    const metadata = pageMetadata("en", en, page);
    expect(metadata.openGraph).toMatchObject({
      title: "TEST PAGE TITLE",
      description: "TEST PAGE DESCRIPTION",
      url: `${siteUrl}/en/privacy`,
      locale: "en_US",
    });
  });

  // FLU-137: a page with its own picture shares that one, at 1200 × 630.
  it("shares the page's own picture and its alt text, when it has one", () => {
    const metadata = pageMetadata("en", en, {
      ...page,
      image: { url: "https://cdn.sanity.io/test.jpg", alt: "TEST ALT" },
    });
    expect(metadata.openGraph?.images).toEqual([
      {
        url: "https://cdn.sanity.io/test.jpg",
        width: 1200,
        height: 630,
        alt: "TEST ALT",
      },
    ]);
  });

  it("shares the home page's picture when it has none of its own", () => {
    const metadata = pageMetadata("en", en, page);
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
    const data = studioJsonLd("es", es, details);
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
        streetAddress: "Justo Salvador Maldonado Salvador 186, La Punta",
        addressLocality: "Puerto Escondido",
        addressRegion: "Oaxaca",
        postalCode: "70934",
        addressCountry: "MX",
      },
      geo: { "@type": "GeoCoordinates" },
    });
  });

  // One entry per row the owner typed in Sanity, 24-hour times untouched.
  it("gives the opening hours from the Studio details", () => {
    const data = studioJsonLd("en", en, details);
    expect(data.openingHoursSpecification).toEqual([
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
        opens: "06:30",
        closes: "11:30",
      },
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: ["Saturday", "Sunday"],
        opens: "08:30",
        closes: "12:30",
      },
    ]);
  });

  // No Studio details entry published yet (null): still describe the
  // studio, just without the facts that come from Sanity.
  it("leaves out the phone, address and hours when the details aren't published", () => {
    const data = studioJsonLd("en", en, null);
    expect(data).toMatchObject({
      "@type": "ExerciseGym",
      name: "Flux Fitness Studio",
    });
    expect(data).not.toHaveProperty("telephone");
    expect(data).not.toHaveProperty("address");
    expect(data).not.toHaveProperty("openingHoursSpecification");
  });

  it("links the studio's other profiles, so search engines know they're the same business", () => {
    const data = studioJsonLd("en", en, details);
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
