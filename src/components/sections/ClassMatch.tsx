// ClassMatch: the Classes page's "Which class is right for you?" (FLU-118,
// from Kanami's mock-up, docs/design/flux-classes-mockup.html, and sticky
// note). The heading is an h3. Four rows, all fixed text from the dictionary,
// each row clickable as a whole:
// - 3 rows pair a goal with a class ("Want to sweat and build stamina?" →
//   Bike & Beats ↑) and link up to that class's section on this page
//   (classSlug). Class names are never translated.
// - The 4th row is for class packs: See prices (a drawn →), to our Pricing page
//   (pricesHref, FLU-144), in the same tab.
// A class row only shows when its class has a section on this page
// (sectionSlugs), so no row links to a missing #anchor. The pack row always
// shows.
// The link is the class name (or See prices): that's what screen readers
// announce. after:inset-0 stretches its click area over the whole row.
// Tests: ClassMatch.test.tsx

import { Heading } from "@/components/ui/Heading";
import { Section } from "@/components/ui/Section";
import { classSlug } from "@/lib/classSlug";
import Link from "next/link";

type ClassMatchProps = {
  title: string;
  // A goal and the class name it points to (classesPage.match.rows).
  rows: { goal: string; name: string }[];
  // The class pack row: its text and the See prices link's label.
  pack: { text: string; link: string };
  // The slugs of the class sections on this page (ClassDetails).
  sectionSlugs: string[];
  // Where See prices goes: this language's Pricing page ("/en/pricing").
  pricesHref: string;
};

// Each row: the goal, then its link, with a sand line under it.
const rowClasses =
  "relative flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-brand-sand py-5";
// The link's label: small caps like the mock-up's labels. after:absolute
// after:inset-0 makes the whole row (the relative <li>) clickable.
const linkClasses =
  "inline-flex min-h-11 items-center gap-2 text-label font-bold tracking-label uppercase after:absolute after:inset-0 hover:underline decoration-2 underline-offset-6 md:text-label-lg";

// The "→" after See prices: on to our Pricing page (drawn like UpArrow, so
// it matches it).
function RightArrow() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      width="16"
      height="16"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

// The "↑" after a class name: back up to its section on this page.
function UpArrow() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      width="16"
      height="16"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 19V5M6 11l6-6 6 6" />
    </svg>
  );
}

export function ClassMatch({
  title,
  rows,
  pack,
  sectionSlugs,
  pricesHref,
}: ClassMatchProps) {
  const shownRows = rows.filter((row) =>
    sectionSlugs.includes(classSlug(row.name)),
  );
  return (
    <Section>
      <div className="mx-auto flex max-w-220 flex-col gap-8 md:gap-10">
        <div className="text-center">
          <Heading level={3}>{title}</Heading>
        </div>
        <ul className="border-t border-brand-sand">
          {shownRows.map((row) => (
            <li key={row.name} className={rowClasses}>
              <p>{row.goal}</p>
              <a href={`#${classSlug(row.name)}`} className={linkClasses}>
                <span translate="no">{row.name}</span>
                <UpArrow />
              </a>
            </li>
          ))}
          <li className={rowClasses}>
            <p>{pack.text}</p>
            <Link href={pricesHref} className={linkClasses}>
              {pack.link}
              <RightArrow />
            </Link>
          </li>
        </ul>
      </div>
    </Section>
  );
}
