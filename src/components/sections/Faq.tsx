// 6. FAQ: common questions that open and close when tapped (an "accordion").
// Questions and answers will come from Sanity. Later this can also feed
// structured data (JSON-LD) for search.
// Only the first 4 questions show at first; FaqShowMore adds a "Show more
// questions" row (like a drop-down) for the rest. This file stays a server component; FaqShowMore
// is the small client part.

import { Heading } from "@/components/ui/Heading";
import { Section } from "@/components/ui/Section";
import { FaqShowMore } from "./FaqShowMore";
import type { Dictionary } from "@/lib/i18n";

type FaqItem = {
  question: string;
  answer: string;
};

interface FaqProps {
  dict: Dictionary["faq"];
  items: FaqItem[];
}

// How many questions show before "Show more". With this many or fewer,
// every question shows and there's no button.
const FIRST_SHOWN = 4;

export function Faq({ dict, items }: FaqProps) {
  const shown = items.slice(0, FIRST_SHOWN);
  const hidden = items.slice(FIRST_SHOWN);

  return (
    <Section>
      <div className="grid gap-6 md:grid-cols-[4fr_7fr] md:gap-24">
        <div className="flex flex-col gap-3 md:gap-5">
          <p className="text-label md:text-label-lg tracking-label font-bold uppercase">
            {dict.label}
          </p>
          <Heading>{dict.title}</Heading>
        </div>
        <div className="border-t border-brand-sand">
          {shown.map((item) => (
            <FaqQuestion key={item.question} item={item} />
          ))}
          {hidden.length > 0 && (
            <FaqShowMore
              labels={{ showMore: dict.showMore, showLess: dict.showLess }}
            >
              {hidden.map((item) => (
                <FaqQuestion key={item.question} item={item} />
              ))}
            </FaqShowMore>
          )}
        </div>
      </div>
    </Section>
  );
}

// One question: tap it to open or close its answer.
function FaqQuestion({ item }: { item: FaqItem }) {
  return (
    <details className="group border-b border-brand-sand">
      <summary className="flex min-h-17 cursor-pointer list-none items-center justify-between gap-4 py-3 font-bold md:min-h-20 md:gap-6 md:py-4 [&::-webkit-details-marker]:hidden">
        <span>{item.question}</span>
        <span
          aria-hidden="true"
          className="flex size-10 flex-none items-center justify-center rounded-full border-[1.5px] border-brand-black md:size-11"
        >
          <svg
            viewBox="0 0 24 24"
            className="size-5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          >
            <path d="M5 12h14" />
            <path d="M12 5v14" className="group-open:hidden" />
          </svg>
        </span>
      </summary>
      <p className="pb-5 pr-14 md:pb-7 md:pr-20">{item.answer}</p>
    </details>
  );
}
