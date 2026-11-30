// Section: wraps every landing page section so spacing, width, and backgrounds
// stay the same everywhere.
// - Background: white (the default), sand, or black
// - Black sections are marked with data-dark, so the floating "Book a class"
//   button (FloatingButton) turns white over them
// - An optional id, so in-page links work (e.g. /en#classes)
// Tests to write first: Section.test.tsx

import { ReactNode } from "react";

const backgrounds = {
  white: "bg-brand-white",
  sand: "bg-brand-sand",
  black: "bg-brand-black text-brand-white",
};

type SectionProps = {
  id?: string;
  background?: keyof typeof backgrounds;
  children: ReactNode;
};

export function Section({ id, background = "white", children }: SectionProps) {
  return (
    <section
      id={id}
      data-dark={background === "black" || undefined}
      className={`${backgrounds[background]} py-section md:py-section-lg px-gutter md:px-gutter-lg`}
    >
      <div className="max-w-content mx-auto">{children}</div>
    </section>
  );
}
