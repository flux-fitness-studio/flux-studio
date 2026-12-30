// FeralFlowStrip: the sand strip under the Wellness page's hero (FLU-130
// mock-up), the one place Feral Flow's own brand shows: her logo in black,
// then her quote (from Sanity) large and in italics, centred.
// - Sand on purpose: the only sand section background outside the Footer
//   (see the note in Footer.tsx). Black on sand passes contrast.
// - The logo is public/feral-flow-logo-black.png (transparent, 1636 × 1063,
//   FLU-129). Its alt text names the business, from the dictionary, with
//   translate="no": browsers translate alt text too (FLU-77).
// - The quote is a <blockquote>: it's Feral Flow speaking, not Flux.
// - Italic: neither of the site's fonts has its italic loaded, so the
//   browser slants the body font (like the coach pop-up's fun fact).
// Tests: FeralFlowStrip.test.tsx

import Image from "next/image";
import { Section } from "@/components/ui/Section";
import { keepNames } from "@/lib/keepNames";

type FeralFlowStripProps = {
  quote: string; // from Sanity
  logoAlt: string; // from the dictionary
};

export function FeralFlowStrip({ quote, logoAlt }: FeralFlowStripProps) {
  return (
    <Section background="sand">
      <div className="flex flex-col items-center gap-6 text-center md:gap-8">
        {/* 160px wide on phones, 220px on desktop; the height follows. */}
        <Image
          src="/feral-flow-logo-black.png"
          alt={logoAlt}
          translate="no"
          width={1636}
          height={1063}
          sizes="(min-width: 768px) 220px, 160px"
          className="h-auto w-40 md:w-55"
        />
        <blockquote className="max-w-3xl font-body text-[26px] leading-[1.3] italic md:text-[36px]">
          <p>{keepNames(quote)}</p>
        </blockquote>
      </div>
    </Section>
  );
}
