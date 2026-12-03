// 7. Call to action: a closing band for travelers ("Visiting Puerto Escondido?
// Drop-ins welcome.") with a See prices button to the Fitco packages page.
// Not on the page for now (decided 12-03): the floating button already handles
// booking. It's ready to add back to page.tsx if the team wants it.
// - White, with a thin sand line on top: sand is kept for the Footer
// - The line is a paragraph at the card-title size (24px / 32px), not a section
//   heading: a 64px heading was far too big for one sentence
// - The button is outlined (secondary), so it doesn't compete with "Book a class"
// Fitco links open in a new browser tab. Button does this for any outside link.

import { Section } from "@/components/ui/Section";
import { Button } from "@/components/ui/Button";
import type { Dictionary } from "@/lib/i18n";
import { fitcoPackagesUrl } from "@/lib/site";

interface CallToActionProps {
  dict: Dictionary["callToAction"];
}

export function CallToAction({ dict }: CallToActionProps) {
  return (
    <Section>
      <div className="flex flex-col items-start gap-6 border-t border-brand-sand pt-10 md:flex-row md:items-center md:justify-between md:gap-12 md:pt-12">
        <p className="font-heading text-heading-3 md:text-heading-3-lg">
          {dict.title}
        </p>
        {/* flex-none: the button keeps its size, so "Ver precios" never wraps
            onto two lines next to the longer Spanish sentence. */}
        <div className="flex-none">
          <Button href={fitcoPackagesUrl} variant="secondary">
            {dict.cta}
          </Button>
        </div>
      </div>
    </Section>
  );
}
