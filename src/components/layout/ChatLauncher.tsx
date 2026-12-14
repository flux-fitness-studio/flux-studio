"use client";
// ChatLauncher: the floating "Chat with Flux" button, on every page (FLU-84,
// Track C: C1). Clicking it opens the chat window (ChatWindow).
// - A round 56px button with just a chat bubble icon (the wireframe). The
//   dictionary label ("Chat with Flux") is its aria-label, for screen readers.
// - White over dark sections and photos, black over light ones, like "View
//   schedule" (useOverDark.ts)
// - Small on purpose: the chat window's code is only downloaded the first time
//   a visitor opens it (lazy loading, docs/ROADMAP.md, Phase 2 chat). Never
//   import ChatWindow statically, here or anywhere else.
// - Closing (× or Escape) puts focus back on this button, so keyboard users
//   don't lose their place.
// - Placement: bottom right, above "View schedule" on phones (16px right, 80px
//   bottom). On desktop, 24px from the right and 30px from the bottom, so its
//   middle lines up with the middle of "View schedule" (64px tall, 26px from
//   the bottom: both middles are 58px up).
// "use client" because it remembers whether the chat is open.
// Tests: ChatLauncher.test.tsx
// Docs: node_modules/next/dist/docs/01-app/02-guides/lazy-loading.md

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { Button } from "@/components/ui/Button";
import type { Dictionary } from "@/lib/i18n";
import { useOverDark } from "./useOverDark";

// dynamic(): loads ChatWindow's code only when it's first shown.
// ssr: false: it never shows on the server (the chat starts closed).
const ChatWindow = dynamic(
  () => import("./ChatWindow").then((module) => module.ChatWindow),
  { ssr: false },
);

interface ChatLauncherProps {
  text: Dictionary["chat"];
  locale: string; // "en" or "es"
}

export function ChatLauncher({ text, locale }: ChatLauncherProps) {
  const [open, setOpen] = useState(false);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  // Same color switching as "View schedule": white over dark sections, black
  // over light ones (useOverDark.ts).
  const overDark = useOverDark(wrapperRef);

  // useCallback: keeps the same function between renders, so ChatWindow's
  // Escape listener isn't removed and added again every time.
  const close = useCallback(() => setOpen(false), []);

  // Once the chat has closed, put focus back on the launcher. This runs after
  // the chat window is gone: on phones it makes the page (and this button)
  // inert while it's open, and browsers can't focus an inert element.
  const wasOpen = useRef(false);
  useEffect(() => {
    if (wasOpen.current && !open) launcherRef.current?.focus();
    wasOpen.current = open;
  }, [open]);

  return (
    <>
      <div
        ref={wrapperRef}
        className="fixed right-4 bottom-20 z-20 md:right-6 md:bottom-7.5"
      >
        <Button
          ref={launcherRef}
          tone={overDark ? "light" : "dark"}
          size="icon"
          aria-label={text.launcher}
          onClick={() => setOpen((isOpen) => !isOpen)}
          aria-expanded={open}
          aria-haspopup="dialog"
        >
          {/* Chat bubble, in the same outline style as the site's other icons.
              currentColor: the button's text color, so it switches with the
              button (white on black, black on white). aria-hidden: the
              aria-label already says what the button does. */}
          <svg
            viewBox="0 0 24 24"
            width="24"
            height="24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className="shrink-0"
          >
            <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" />
          </svg>
        </Button>
      </div>
      {open && <ChatWindow text={text} locale={locale} onClose={close} />}
    </>
  );
}
