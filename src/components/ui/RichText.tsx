// RichText: shows rich text from Sanity (Portable Text) with the site's
// styles (docs/BRAND.md). Used by TextPage (Privacy and Policies, FLU-73).
// The Studio's editor (studio/schemaTypes/pageText.ts) offers only these:
// - Paragraphs: body text (the page default, no class needed)
// - Subheadings: h2, with Heading at the small (h3) size (the page title is
//   the h1, and the landing page's section size was too big here)
// - Bullet lists, bold, and links
// - Links: web addresses open in a new tab (like Button's outside links);
//   email addresses open the visitor's email app. Anything else (like
//   "javascript:") shows as plain text: the Studio only allows http, https
//   and mailto, but text can reach Sanity without the Studio.
// Works in Server Components: no JavaScript is sent to the browser for it.
// Tests: RichText.test.tsx

import {
  PortableText,
  type PortableTextBlock,
  type PortableTextComponents,
} from "@portabletext/react";
import { Heading } from "./Heading";

// Is this a link address we're happy to show?
function isSafeHref(href: unknown): href is string {
  return typeof href === "string" && /^(https?:|mailto:)/i.test(href);
}

const components: PortableTextComponents = {
  block: {
    normal: ({ children }) => <p>{children}</p>,
    // Extra space above each subheading, so each part of the text stands on
    // its own (the column's gap adds the rest).
    h2: ({ children }) => (
      <div className="mt-4 md:mt-6">
        <Heading size="small">{children}</Heading>
      </div>
    ),
  },
  list: {
    bullet: ({ children }) => (
      <ul className="flex list-disc flex-col gap-2 pl-6">{children}</ul>
    ),
  },
  listItem: {
    bullet: ({ children }) => <li className="pl-1">{children}</li>,
  },
  marks: {
    strong: ({ children }) => <strong className="font-bold">{children}</strong>,
    link: ({ value, children }) => {
      const href: unknown = value?.href;
      if (!isSafeHref(href)) return <>{children}</>;
      const isWeb = /^https?:/i.test(href);
      return (
        <a
          href={href}
          target={isWeb ? "_blank" : undefined}
          rel={isWeb ? "noopener noreferrer" : undefined}
          className="underline decoration-1 underline-offset-4 hover:decoration-2"
        >
          {children}
        </a>
      );
    },
  },
};

type RichTextProps = {
  value: PortableTextBlock[];
};

export function RichText({ value }: RichTextProps) {
  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <PortableText value={value} components={components} />
    </div>
  );
}
