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
// - Only shows once the answer engine says it's up (C2, FLU-89): a health
//   check runs once when the page loads (src/lib/chatHealth.ts). Until it
//   answers, and if the engine is down, slow or broken, nothing renders: no
//   error and no empty button. Pass checkHealth to use a different check.
// "use client" because it remembers whether the chat is open and asks the
// health check from the visitor's browser.
// Tests: ChatLauncher.test.tsx
// Docs: node_modules/next/dist/docs/01-app/02-guides/lazy-loading.md

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { Button } from "@/components/ui/Button";
import { checkChatHealth } from "@/lib/chatHealth";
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
  // Says if the answer engine is up. Defaults to GET /api/health
  // (src/lib/chatHealth.ts). The signal stops it if the launcher goes away.
  // Pass a function that stays the same between renders, or it runs again.
  checkHealth?: (signal: AbortSignal) => Promise<boolean>;
}

export function ChatLauncher({
  text,
  locale,
  checkHealth = checkChatHealth,
}: ChatLauncherProps) {
  const [open, setOpen] = useState(false);
  // false until the health check says the engine is up.
  const [healthy, setHealthy] = useState(false);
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

  // Ask once, when the launcher first shows up on the page. If the launcher
  // goes away first, stop the check and ignore its answer. A check that
  // fails counts as "down", without an error on the page: whether its Promise
  // rejects or it throws before returning one (try/catch below).
  useEffect(() => {
    const controller = new AbortController();
    let check: Promise<boolean>;
    try {
      check = checkHealth(controller.signal);
    } catch {
      return () => controller.abort(); // stays hidden
    }
    check.then(
      (up) => {
        if (!controller.signal.aborted) setHealthy(up);
      },
      () => {},
    );
    return () => controller.abort();
  }, [checkHealth]);

  // Not up (yet): render nothing at all, so there's no button that doesn't work.
  if (!healthy) return null;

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
