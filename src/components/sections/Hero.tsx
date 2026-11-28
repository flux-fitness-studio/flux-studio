// 1. Hero: the first screen.
// - Full-screen photo of the studio with a dark overlay
// - The motto "Échale mami, dale papi" as the page's main heading (stays in
//   Spanish on both languages)
// - A short tagline in the current language
// - The main button: "Book a class", linking to the Fitco schedule
//   (the link lives in src/lib/site.ts)
// Fitco links (booking and payment) open in a new browser tab. Button already
// does this for any outside link, so there's nothing to add here.
// Tests to write first: Hero.test.tsx

import { Heading } from "@/components/ui/Heading";
import { Button } from "@/components/ui/Button";
import { fitcoScheduleUrl } from "@/lib/site";
import type { Dictionary } from "@/lib/i18n";

interface HeroProps {
  dict: Dictionary["hero"];
}

export function Hero({ dict }: HeroProps) {
  return (
    <>
      <Heading level={1}>{dict.motto}</Heading>
      <p>{dict.tagline}</p>
      <Button href={fitcoScheduleUrl} tone="light">
        {dict.cta}
      </Button>
    </>
  );
}
