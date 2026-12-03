// 7. Call to action: a full-width band at the end of the page with a short line
// and the same "Book a class" button as the hero, linking to the Fitco schedule
// (the link lives in src/lib/site.ts).
// Fitco links (booking and payment) open in a new browser tab. Button already
// does this for any outside link, so there's nothing to add here.
// Tests to write first: CallToAction.test.tsx

import { Heading } from "@/components/ui/Heading";
import { Section } from "@/components/ui/Section";
import { Button } from "@/components/ui/Button";
import type { Dictionary } from "@/lib/i18n";
import { fitcoScheduleUrl } from "@/lib/site";

interface CallToActionProps {
  dict: Dictionary["callToAction"];
}

export function CallToAction({ dict }: CallToActionProps) {
  return (
    <div className="flex flex-col items-start gap-8 md:flex-row md:items-center md:justify-between md:gap-12">
      <Section background="sand">
        <Heading>{dict.title}</Heading>
        <Button href={fitcoScheduleUrl}>{dict.cta}</Button>
      </Section>
    </div>
  );
}
