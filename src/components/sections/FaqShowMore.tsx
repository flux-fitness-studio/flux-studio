"use client";
// FaqShowMore: the FAQ's "Show more questions" / "Show fewer questions" row
// and the questions it hides (everything after the first 4, passed in as
// children).
// - "use client" because it remembers whether the list is open. Faq.tsx stays
//   a server component: the questions in children are still rendered on the
//   server, and only this row's code goes to the browser ("interleaving"
//   in node_modules/next/dist/docs/01-app/01-getting-started/
//   05-server-and-client-components.md).
// - Closed, the questions stay in the HTML (for search, and the JSON-LD
//   later) but the hidden attribute hides them on screen and from screen
//   readers.
// - It looks like a drop-down, not the site's Button (Kanami: a pill looks
//   like it takes you somewhere else), and not like another question:
//   - the label in Button's text style (bold, 15px, uppercase, wide
//     letter-spacing), then a white chevron in a solid black circle (the
//     same size as the questions' outlined +), centered together
//   - the chevron points down, and turns to point up when open (200ms; at
//     once with reduced motion)
//   - the whole row is the tap area, with a sand bottom line like the
//     questions. The line above it is the last question's bottom line.
// - The row says whether the list is open (aria-expanded) and which list it
//   opens (aria-controls). It stays in place, so focus isn't lost.
// Tests: Faq.test.tsx

import { ReactNode, useId, useState } from "react";

type FaqShowMoreProps = {
  children: ReactNode;
  // "Show more questions" and "Show fewer questions", from the dictionary.
  labels: { showMore: string; showLess: string };
};

export function FaqShowMore({ children, labels }: FaqShowMoreProps) {
  const [open, setOpen] = useState(false);
  const listId = useId();

  return (
    <>
      <div id={listId} hidden={!open}>
        {children}
      </div>
      {/* Full width and as tall as a question row (min-h-17 is 68px, well
          over the 44px tap target). */}
      <button
        type="button"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen(!open)}
        className="flex min-h-17 w-full cursor-pointer items-center justify-center gap-3 border-b border-brand-sand py-3 md:min-h-20 md:py-4"
      >
        {/* Button's text classes (Button.tsx). */}
        <span className="font-body text-[15px] font-bold uppercase tracking-button">
          {open ? labels.showLess : labels.showMore}
        </span>
        <span
          aria-hidden="true"
          className="flex size-10 flex-none items-center justify-center rounded-full bg-brand-black text-brand-white md:size-11"
        >
          <svg
            viewBox="0 0 24 24"
            className={`size-5 transition-transform duration-200 motion-reduce:transition-none ${open ? "rotate-180" : ""}`}
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="m6 9 6 6 6-6" />
          </svg>
        </span>
      </button>
    </>
  );
}
