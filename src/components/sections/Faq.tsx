// 6. FAQ: common questions that open and close when tapped (an "accordion").
// Questions and answers will come from Sanity. Later this can also feed
// structured data (JSON-LD) for search.
// Tests to write first: Faq.test.tsx

import { Heading } from "@/components/ui/Heading";
import { Section } from "@/components/ui/Section";
import type { Dictionary } from "@/lib/i18n";

type FaqItem = {
  question: string;
  answer: string;
};

interface FaqProps {
  dict: Dictionary["faq"];
  items: FaqItem[];
}

export function Faq({ dict, items }: FaqProps) {
  return (
    <Section>
      <Heading>{dict.title}</Heading>
      {items.map((item) => (
        <details key={item.question}>
          <summary>{item.question}</summary>
          <p>{item.answer}</p>
        </details>
      ))}
    </Section>
  );
}
