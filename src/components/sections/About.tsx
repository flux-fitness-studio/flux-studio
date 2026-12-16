// 3. About the studio, in two parts (one section on the page):
// - About us (FLU-45): the title and intro, with square photos of the studio
//   that switch when tapped. All of it comes from Sanity (getAbout in
//   src/lib/sanity/about.ts); no small label (section intros are Title +
//   Intro only, decided 12-03). Phone: text, then the photos. Desktop: side
//   by side.
// - Visit us (FLU-68): a Google Map, the address, phone, opening hours and a
//   Get directions button. Fixed text from the dictionary; the phone, address
//   and hours from Sanity (getStudioDetails in src/lib/sanity/studioDetails.ts),
//   the same ones the search-engine data uses; the map pin and Maps link from
//   src/lib/site.ts. Left out until the Studio details entry is published.
//   Phone: title, map, details, button.
//   Desktop: the map on the left (wider), details and button on the right.
//   The phone number is also the studio's WhatsApp (confirmed by the owner,
//   12-04), so there's a "Chat with us" button too. When the Flux chat is up
//   it opens the chat window instead, with WhatsApp as the fallback (C4,
//   FLU-91, ChatWithUs.tsx).
// Tests: About.test.tsx
import { Button } from "@/components/ui/Button";
import { Heading } from "@/components/ui/Heading";
import { PhotoSwitcher } from "@/components/ui/PhotoSwitcher";
import { Section } from "@/components/ui/Section";
import type { Dictionary } from "@/lib/i18n";
import type { AboutContent } from "@/lib/sanity/about";
import type { StudioDetails } from "@/lib/sanity/studioDetails";
import { studio } from "@/lib/site";
import { ChatWithUs } from "./ChatWithUs";

// A Google Maps embed pinned on the studio's coordinates. No API key needed.
const mapUrl = `https://maps.google.com/maps?q=${studio.geo.latitude},${studio.geo.longitude}&z=16&output=embed`;

// The small all-caps style above titles and over each detail.
const labelStyle =
  "text-label md:text-label-lg tracking-label font-bold uppercase";

type AboutProps = {
  dict: Dictionary["about"];
  content: AboutContent;
  // null: the Studio details entry isn't published yet, so no Visit us.
  details: StudioDetails | null;
};

export function About({ dict, content, details }: AboutProps) {
  return (
    <Section id="about">
      <div className="grid gap-8 md:grid-cols-2 md:items-center md:gap-24">
        <div className="flex flex-col gap-4 md:gap-6">
          <Heading>{content.title}</Heading>
          <p className="text-body md:text-body-lg">{content.intro}</p>
        </div>
        <PhotoSwitcher photos={content.photos} nextLabel={dict.nextPhoto} />
      </div>

      {details && <VisitUs dict={dict} details={details} />}
    </Section>
  );
}

// Visit us: the map, the studio details, and the WhatsApp and directions
// buttons.
type VisitUsProps = {
  dict: Dictionary["about"];
  details: StudioDetails;
};

function VisitUs({ dict, details }: VisitUsProps) {
  // The phone number as digits only: "+52 954 127 3792" → "529541273792".
  const phoneDigits = details.phone.replace(/\D/g, "");
  // A tap on a phone calls it.
  const phoneHref = `tel:+${phoneDigits}`;
  // Opens a WhatsApp chat with the studio (wa.me wants digits, no "+").
  const whatsappUrl = `https://wa.me/${phoneDigits}`;
  // "Puerto Escondido, Oaxaca 70934": the second line of the address.
  const { address } = details;
  const cityLine = `${address.city}, ${address.region} ${address.postalCode}`;

  return (
    <div className="mt-section md:mt-section-lg flex flex-col gap-8 md:gap-12">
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
            <ChatWithUs whatsappUrl={whatsappUrl} label={dict.whatsapp} />
            <Button href={studio.googleMapsUrl} variant="secondary">
              {dict.directions}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
