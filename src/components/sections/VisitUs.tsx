// Visit us (FLU-68): a Google Map, the address, phone, opening hours, and
// WhatsApp and Get directions buttons. Part of the closing Call to Action
// (CallToAction.tsx), at its top, since 01-02: a web developer's review moved
// the map from About (the 3rd section) to the end of the page, where the
// owner's SEO doc puts "Find us", right before the closing call to action.
// - Fixed text from the dictionary (still under "about", where it has been
//   since FLU-68); the phone, address and hours from Sanity
//   (getStudioDetails in src/lib/sanity/studioDetails.ts), the same ones the
//   search-engine data uses; the map pin and Maps link from src/lib/site.ts.
//   Left out until the Studio details entry is published.
// - Phone: title, map, details, buttons.
//   Desktop: the map on the left (wider), details and buttons on the right.
// - The phone number is also the studio's WhatsApp (confirmed by the owner,
//   12-04), so there's a WhatsApp button too. It always opens WhatsApp, even
//   when the Flux chat is up (12-21): under the phone number, visitors expect
//   a real person, and the chat button is there for Fluxbot.
// Tests: CallToAction.test.tsx ("Visit us")
import { Button } from "@/components/ui/Button";
import { Heading } from "@/components/ui/Heading";
import type { Dictionary } from "@/lib/i18n";
import type { StudioDetails } from "@/lib/sanity/studioDetails";
import { studio, whatsappUrlFor } from "@/lib/site";

// A Google Maps embed pinned on the studio's coordinates. No API key needed.
const mapUrl = `https://maps.google.com/maps?q=${studio.geo.latitude},${studio.geo.longitude}&z=16&output=embed`;

// The small all-caps style above titles and over each detail.
const labelStyle =
  "text-label md:text-label-lg tracking-label font-bold uppercase";

export type VisitUsProps = {
  dict: Dictionary["about"];
  details: StudioDetails;
};

export function VisitUs({ dict, details }: VisitUsProps) {
  // The phone number as digits only: "+52 954 127 3792" → "529541273792".
  const phoneDigits = details.phone.replace(/\D/g, "");
  // A tap on a phone calls it.
  const phoneHref = `tel:+${phoneDigits}`;
  // Opens a WhatsApp chat with the studio (shared with Fluxbot's link).
  const whatsappUrl = whatsappUrlFor(details.phone);
  // "Puerto Escondido, Oaxaca 70934": the second line of the address.
  const { address } = details;
  const cityLine = `${address.city}, ${address.region} ${address.postalCode}`;

  return (
    // The CallToAction section has no side margins on phones (its photo goes
    // edge to edge), so this adds its own 20px (px-gutter), and 48px above
    // and below. Desktop: the section's 40px margins and the 1200px column;
    // 96px above, the usual gap after the FAQ, and 48px before the band, the
    // same white as under it, so the map and the band read as one closing
    // area rather than two sections.
    <div className="flex flex-col gap-8 px-gutter py-section md:mx-auto md:max-w-content md:gap-12 md:px-0 md:pt-section-lg md:pb-section">
      <div className="flex flex-col gap-3 md:gap-5">
        <p className={labelStyle}>{dict.visitLabel}</p>
        <Heading>{dict.visitTitle}</Heading>
      </div>
      <div className="grid gap-8 md:grid-cols-[3fr_2fr] md:gap-16">
        {/* loading="lazy": the map is heavy, so it loads only when the
              visitor scrolls near it. The set height stops the page jumping
              while it loads. Google may set cookies through it (privacy
              policy). */}
        <iframe
          src={mapUrl}
          title={dict.mapTitle}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          className="h-60 w-full rounded-2xl border-0 md:h-full md:min-h-96"
        />
        <div className="flex flex-col gap-6 text-body md:text-body-lg">
          <div>
            <h3 className={labelStyle}>{dict.address}</h3>
            <p>
              {address.street}
              <br />
              {cityLine}
            </p>
          </div>
          <div>
            <h3 className={labelStyle}>{dict.phone}</h3>
            <a
              href={phoneHref}
              className="inline-flex min-h-11 items-center hover:underline"
            >
              {details.phone}
            </a>
          </div>
          <div>
            <h3 className={labelStyle}>{dict.hours}</h3>
            <ul>
              {details.hoursLines.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </div>
          {/* Both open in a new tab (Button does that for outside links). */}
          <div className="flex flex-wrap gap-3">
            <Button href={whatsappUrl}>{dict.whatsapp}</Button>
            <Button href={studio.googleMapsUrl} variant="secondary">
              {dict.directions}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
