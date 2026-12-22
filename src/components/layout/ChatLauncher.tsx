"use client";
// ChatLauncher: the floating "Chat with Fluxbot" button, on every page (FLU-84,
// Track C: C1). Clicking it opens the chat window (ChatWindow).
// - Two shapes (C3, FLU-90), switching where the Header turns white
//   (useOverHero.ts, shared with Header.tsx):
//   - Over the top half of the Hero, with the chat closed: a pill with the
//     chat bubble icon and the dictionary label ("Chat with Fluxbot").
//   - Everywhere else (past half the Hero, while the chat is open, or on pages
//     without a Hero): a round 56px button with just the icon. The label is
//     its aria-label, for screen readers.
//   The change takes 700ms (ease-out: it starts moving straight away, then
//   slows into the circle), except with reduced motion: the label stays on
//   the page and folds away (width, fade, gap) instead of vanishing, and the
//   button's width follows it. Its own padding, height and colour take 700ms
//   too (*:duration-700 on the row, over Button's 200ms).
// - White over dark sections and photos, black over light ones
//   (useOverDark.ts)
// - Small on purpose: the chat window's code is only downloaded the first time
//   a visitor opens it (lazy loading, docs/ROADMAP.md, Phase 2 chat). Never
//   import ChatWindow statically, here or anywhere else.
// - Closing (× or Escape) puts focus back on this button, so keyboard users
//   don't lose their place.
// - Placement: bottom right, in a 56px-tall row that centres both shapes on
//   the same line, so the shrink never moves the launcher's middle.
//   - Phones: the bottom right corner, 16px from the right and 16px from the
//     bottom (FLU-108). It used to sit 96px up to leave room for the floating
//     "View schedule" button, which FLU-107 removed.
//   - Desktop: 24px from the right and 30px from the bottom.
// - Only shows once the answer engine says it's up (C2, FLU-89): a health
//   check runs once when the page loads (src/lib/chatHealth.ts). Until it
//   answers, and if the engine is down, slow or broken, nothing renders: no
//   error and no empty button. Pass checkHealth to use a different check.
// - Other buttons can open the chat (like "Chat with us" in About, C4,
//   FLU-91): they send OPEN_CHAT_EVENT (src/lib/openChat.ts). The launcher
//   only answers while it's up, so otherwise they fall back (WhatsApp).
// "use client" because it remembers whether the chat is open and asks the
// health check from the visitor's browser.
// Tests: ChatLauncher.test.tsx
// Docs: node_modules/next/dist/docs/01-app/02-guides/lazy-loading.md

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { Button } from "@/components/ui/Button";
import { checkChatHealth } from "@/lib/chatHealth";
import { OPEN_CHAT_EVENT } from "@/lib/openChat";
import type { Dictionary } from "@/lib/i18n";
import { useOverDark } from "./useOverDark";
import { useOverHero } from "./useOverHero";

// dynamic(): loads ChatWindow's code only when it's first shown.
// ssr: false: it never shows on the server (the chat starts closed).
const ChatWindow = dynamic(
  () => import("./ChatWindow").then((module) => module.ChatWindow),
  { ssr: false },
);

interface ChatLauncherProps {
  text: Dictionary["chat"];
  locale: string; // "en" or "es"
  // The studio's WhatsApp chat (wa.me/…), passed on to ChatWindow for
  // [whatsapp] in Fluxbot's answers (FLU-115). null if there's no phone yet.
  whatsappUrl?: string | null;
  // Says if the answer engine is up. Defaults to GET /api/health
  // (src/lib/chatHealth.ts). The signal stops it if the launcher goes away.
  // Pass a function that stays the same between renders, or it runs again.
  checkHealth?: (signal: AbortSignal) => Promise<boolean>;
}

export function ChatLauncher({
  text,
  locale,
  whatsappUrl,
  checkHealth = checkChatHealth,
}: ChatLauncherProps) {
  const [open, setOpen] = useState(false);
  // false until the health check says the engine is up.
  const [healthy, setHealthy] = useState(false);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  // White over dark sections, black over light ones (useOverDark.ts).
  const overDark = useOverDark(wrapperRef);
  // In the top half of the Hero? (useOverHero.ts, same point as the Header.)
  // On the server it doesn't matter: the launcher only shows once the health
  // check has answered, in the browser.
  const overHero = useOverHero(false);
  // The pill only over the top of the Hero, and never while the chat is open.
  const pill = overHero && !open;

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

  // While the chat is up, other buttons can open it (src/lib/openChat.ts).
  // Cancelling the event tells them it opened, so they don't fall back.
  useEffect(() => {
    if (!healthy) return;
    function openFromElsewhere(event: Event) {
      event.preventDefault();
      setOpen(true);
    }
    window.addEventListener(OPEN_CHAT_EVENT, openFromElsewhere);
    return () => window.removeEventListener(OPEN_CHAT_EVENT, openFromElsewhere);
  }, [healthy]);

  // Not up (yet): render nothing at all, so there's no button that doesn't work.
  if (!healthy) return null;

  return (
    <>
      <div
        ref={wrapperRef}
        className="fixed right-4 bottom-4 z-20 flex h-14 items-center *:duration-700 *:ease-out md:right-6 md:bottom-7.5"
      >
        <Button
          ref={launcherRef}
          tone={overDark ? "light" : "dark"}
          size={pill ? "normal" : "icon"}
          // The pill shows the label, so it's already its name.
          aria-label={pill ? undefined : text.launcher}
          onClick={() => setOpen((isOpen) => !isOpen)}
          aria-expanded={open}
          aria-haspopup="dialog"
        >
          {/* Chat bubble, in the same outline style as the site's other icons.
              currentColor: the button's text color, so it switches with the
              button (white on black, black on white). aria-hidden: the
              label (shown, or the aria-label) already says what it does. */}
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
          {/* The label: always here, folded away in the circle. max-w: a real
              width to shrink from (width: auto can't be animated); it fits the
              longest label ("Chatea con Fluxbot", 209px at 15px; 224px here,
              FLU-108). Folded, it's
              hidden from screen readers too: the aria-label names the button
              then. */}
          <span
            aria-hidden={pill ? undefined : true}
            className={`overflow-hidden whitespace-nowrap transition-all duration-700 ease-out motion-reduce:transition-none ${
              pill ? "ml-2 max-w-56 opacity-100" : "ml-0 max-w-0 opacity-0"
            }`}
          >
            {text.launcher}
          </span>
        </Button>
      </div>
      {open && (
        <ChatWindow
          text={text}
          locale={locale}
          whatsappUrl={whatsappUrl}
          onClose={close}
        />
      )}
    </>
  );
}
