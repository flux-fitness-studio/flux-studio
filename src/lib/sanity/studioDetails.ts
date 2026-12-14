// getStudioDetails: the studio's phone, address and opening hours from Sanity
// (the Studio details entry). Visit us (About.tsx) shows them, and the
// search-engine data (seo.ts) uses the same ones, so they can't disagree.
// Docs: node_modules/next/dist/docs/01-app/01-getting-started/09-revalidating.md
import { cacheLife } from "next/cache";
import { hoursLine, type HoursRow } from "../hours";
import { sanityClient } from "./client";

export type StudioDetails = {
  // Written the international way: "+52 954 127 3792".
  phone: string;
  address: {
    street: string;
    city: string;
    region: string;
    postalCode: string;
  };
  // The hours written for the page's language: "Mon–Fri · 6:30–11:30 AM".
  hoursLines: string[];
  // The same hours as the owner typed them (24-hour times), for search engines.
  hours: HoursRow[];
};

// The question to Sanity, in GROQ:
//   *[_id == "studioDetails"][0]  the one Studio details entry (structure.ts
//                                 gives it this id), or null if it isn't
//                                 published
//   { ... }                       only these fields
const studioDetailsQuery = `*[_id == "studioDetails"][0] {
  phone,
  address { street, city, region, postalCode },
  hours[] { days, opens, closes }
}`;

// The entry the way Sanity sends it.
type StudioDetailsEntry = Omit<StudioDetails, "hoursLines">;

// "es" gives Spanish hours lines; anything else gives English.
// Returns null if the Studio details entry isn't published yet.
export async function getStudioDetails(
  locale: string,
): Promise<StudioDetails | null> {
  // Saved and reused like getFaq: see the comment there (faq.ts).
  "use cache";
  cacheLife("minutes");

  const entry = await sanityClient.fetch<StudioDetailsEntry | null>(
    studioDetailsQuery,
  );
  if (!entry) return null;

  return {
    phone: entry.phone,
    address: entry.address,
    hoursLines: entry.hours.map((row) => hoursLine(row, locale)),
    hours: entry.hours,
  };
}
