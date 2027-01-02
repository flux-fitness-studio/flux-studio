"use client";
// FaqShowMore: the FAQ's "Show more" / "Show less" button and the questions
// it hides (everything after the first 4, passed in as children).
// - "use client" because it remembers whether the list is open. Faq.tsx stays
//   a server component: the questions in children are still rendered on the
//   server, and only this button's code goes to the browser ("interleaving"
//   in node_modules/next/dist/docs/01-app/01-getting-started/
//   05-server-and-client-components.md).
// - Closed, the questions stay in the HTML (for search, and the JSON-LD
//   later) but the hidden attribute hides them on screen and from screen
//   readers.
// - The button says whether the list is open (aria-expanded) and which list
//   it opens (aria-controls). It stays in place, so focus isn't lost.
// Tests: Faq.test.tsx

import { ReactNode, useId, useState } from "react";
import { Button } from "@/components/ui/Button";

type FaqShowMoreProps = {
  children: ReactNode;
  // "Show more" and "Show less", from the dictionary.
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
      <div className="pt-6 md:pt-8">
        <Button
          variant="secondary"
          aria-expanded={open}
          aria-controls={listId}
          onClick={() => setOpen(!open)}
        >
          {open ? labels.showLess : labels.showMore}
        </Button>
      </div>
    </>
  );
}
