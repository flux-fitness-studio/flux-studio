// 5. Coaches: one card per coach sliding in the Marquee (components/ui/Marquee),
// the same row as Classes.
//
// Props, like About: { content }
// - content: { title, intro, coaches }, already in the visitor's language.
//   Show the title (<Heading>) and the intro under it, keeping the owner's
//   paragraph breaks. No small label above the title (decided 12-03, like
//   BLOK).
// - coaches: each { name, src, alt, classes }. Show them in the order they
//   come in (the Order set in the Studio).
//
// Where the content comes from
// - The 12 coaches and the section heading live in Sanity (Studio → Coaches).
//   getCoaches(locale) in src/lib/sanity/coaches.ts fetches them and gives
//   this shape.
// - In page.tsx: <Coaches content={coaches} /> after Classes.
//
// Each card
// - An item in a list (<ul>, one <li> per coach), so screen readers say how
//   many coaches there are.
// - A round portrait: a square frame cut into a circle (`aspect-square
//   rounded-full overflow-hidden`), with next/image inside using `fill` and
//   `object-cover`. src is already cut around the face the owner chose in the
//   Studio (squarePhotoUrl in image.ts).
// - The name, as a card title (<Heading level={3}>). Names are never
//   translated, so the name has translate="no" (FLU-77: a browser turned
//   "Blanca" into "White"), like on the Coaches page.
// - The classes they teach under the name, one per line (a long pair like
//   "Strength & Tempo · Sculpt & Pulse" broke mid-name on phones). Class
//   names are never translated, so they have translate="no" (like the motto
//   in Hero.tsx).
// - The head coach (the Studio's Head coach switch, coach.ts) comes first
//   (getCoaches sorts them) and has a black "Head coach" pill under their
//   name (HeadCoachBadge). It's the only role on these cards, at the
//   owner's request (12-30).
// - No other role, description or button: the cards aren't clickable
//   (FLU-128, Kanami).
//
// "Meet the coaches" (FLU-128): a button under the Marquee to the Coaches
// page, on the left like the title. Only when page.tsx passes `link`, which
// it does once the Coaches page is published (getCoachesPage), so it never
// leads to "page not found".
//
// The Marquee
// - The list goes inside <Marquee ariaLabel={content.title}>. The label is
//   read out when a visitor has reduced motion on and the row becomes
//   scrollable.
// - Each card has space on its right (pr-*), not a gap between cards, so the
//   space stays the same where the loop joins its copies.
//
// The cards are built right here in Coaches.tsx, not as a separate CoachCard
// component (decided 12-05, like Classes): they're only used in this section.
// The coach's classes stay checkboxes in the Studio for launch (coach.ts).
// Tests: Coaches.test.tsx
import Image from "next/image";
import { Button } from "@/components/ui/Button";
import { Heading } from "@/components/ui/Heading";
import { Marquee } from "@/components/ui/Marquee";
import { Section } from "@/components/ui/Section";
import type { CoachesContent } from "@/lib/sanity/coaches";
import { HeadCoachBadge } from "./HeadCoachBadge";

type CoachesProps = {
  content: CoachesContent;
  // The tiny pause button's labels (dict.motion), passed on to the Marquee.
  pauseLabels?: { pause: string; play: string };
  // "See all coaches" and /en/coaches. Left out: no button.
  link?: { href: string; label: string };
  // "Head coach" (dict.coaches.headCoach), on the head coach's card. Left
  // out: no pill.
  headCoachLabel?: string;
};

export function Coaches({
  content,
  pauseLabels,
  link,
  headCoachLabel,
}: CoachesProps) {
  return (
    <Section id="coaches">
      <div className="flex max-w-2xl flex-col gap-4 md:gap-6">
        <Heading>{content.title}</Heading>
        {/* whitespace-pre-line: keeps the line breaks the owner typed in
            Sanity, so her paragraphs stay apart. */}
        <p className="text-body md:text-body-lg whitespace-pre-line">
          {content.intro}
        </p>
      </div>

      <div className="mt-12 md:mt-16">
        <Marquee ariaLabel={content.title} labels={pauseLabels}>
          <ul className="flex">
            {content.coaches.map((coach) => (
              <li key={coach.name} className="shrink-0 pr-6 md:pr-10">
                <div className="flex w-48 flex-col items-center gap-3 text-center md:w-56 md:gap-4">
                  <div className="relative aspect-square w-full overflow-hidden rounded-full">
                    <Image
                      src={coach.src}
                      alt={coach.alt}
                      fill
                      // The card is 192px wide on phones (room for "Strength & Tempo" on one
                      // line), 224px on desktop.
                      sizes="(min-width: 768px) 224px, 192px"
                      className="object-cover"
                    />
                  </div>
                  <Heading level={3}>
                    <span translate="no">{coach.name}</span>
                  </Heading>
                  {coach.headCoach && headCoachLabel && (
                    <HeadCoachBadge label={headCoachLabel} />
                  )}
                  <p
                    translate="no"
                    className="text-label md:text-label-lg tracking-label uppercase"
                  >
                    {coach.classes.map((name) => (
                      <span key={name} className="block">
                        {name}
                      </span>
                    ))}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </Marquee>
      </div>

      {link && (
        <div className="mt-10 md:mt-12">
          <Button href={link.href}>{link.label}</Button>
        </div>
      )}
    </Section>
  );
}
