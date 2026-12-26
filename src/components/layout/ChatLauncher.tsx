"use client";
// ChatLauncher: the floating "Chat with Fluxbot" button, on every page (FLU-84,
// Track C: C1). Clicking it opens the chat window (ChatWindow).
// - Two shapes (C3, FLU-90; FLU-108):
//   - Over the Hero and the video, with the chat closed: a pill with the
//     chat bubble icon and the dictionary label ("Chat with Fluxbot").
//     Those two sections are marked data-chat-pill (useOverChatPill.ts).
//   - Everywhere else (from "We Are Flux" down, even over dark sections,
//     while the chat is open, or on pages without a Hero): a round 56px
//     button with just the icon. The label is its aria-label, for screen
//     readers.
//   It shrinks at the same moment it turns black, where the video ends and
//   "We Are Flux" starts: both checks measure the middle of the launcher.
//   Scrolling back up onto the video opens it back into the pill.
//   The change takes 700ms (ease-out: it starts moving straight away, then
//   slows into the circle), except with reduced motion: the label stays on
//   the page and folds away (width, fade, gap) instead of vanishing, and the
//   button's width follows it. Its own padding, height and colour take 700ms
//   too (*:duration-700 on the row, over Button's 200ms).
// - On hover (FLU-108, with a mouse only: phones can't hover): the chat
//   bubble turns into Fluxbot's robot icon, in both shapes, and the pill's
//   label reads chat.launcherHover ("Ask me anything"). Button is a hover
//   group, so this is just group-hover: classes, no JavaScript. Both texts
//   sit in the same grid cell, so the pill is always as wide as the wider
//   one and doesn't jump on hover. The button's name (aria-label) is always
//   chat.launcher, whatever the hover shows.
// - The peek (FLU-125): phones can't hover, so on touch screens the
//   launcher plays the hover look by itself, on a loop: 3s normal at first,
//   then 3s peek, 7s normal, 3s peek…, for the whole visit, on the pill and
//   the circle alike
//   (useLauncherPeek.ts). The button gets data-peek, and every group-hover:
//   class has a group-data-peek: twin (Button does the same for the sweep),
//   so the circle peeks just like it hovers. Paused while the chat is open
//   (7s normal first when it closes); skipped with reduced motion.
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
import { useOverChatPill } from "./useOverChatPill";
import { useLauncherPeek } from "./useLauncherPeek";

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
  // Over the Hero or the video? (useOverChatPill.ts, FLU-108.) Measures the
  // same point as useOverDark, so the shape and colour change together.
  const overChatPill = useOverChatPill(wrapperRef);
  // The pill only over the Hero and the video, and never while the chat is
  // open.
  const pill = overChatPill && !open;
  // The looping peek on touch screens (FLU-125), on both shapes. Counts from
  // when the launcher really shows (it stays hidden until the health check
  // answers), and pauses while the chat is open.
  const peeking = useLauncherPeek(healthy && !open);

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
          // Always the same name, whichever shape it has and whatever the
          // hover shows ("Ask me anything" is just a visual hint).
          aria-label={text.launcher}
          onClick={() => setOpen((isOpen) => !isOpen)}
          aria-expanded={open}
          aria-haspopup="dialog"
          // Shows the hover look without a hover (FLU-125). "" or absent,
          // like a true/false HTML attribute.
          data-peek={peeking ? "" : undefined}
        >
          {/* Chat bubble, in the same outline style as the site's other icons.
              currentColor: the button's text color, so it switches with the
              button (white on black, black on white). aria-hidden: the
              aria-label already says what it does. Hidden on hover and
              during the peek, when the robot takes its place. */}
          <svg
            data-icon="chat"
            viewBox="0 0 24 24"
            width="24"
            height="24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className="shrink-0 group-hover:hidden group-data-peek:hidden"
          >
            <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" />
          </svg>
          {/* Fluxbot's robot, shown on hover (and during the peek) instead
              of the bubble: an
              original TV-headed robot (antenna "ears", a screen for a head,
              two dot eyes, a small mouth, a stand), in the same outline
              style, drawn only in currentColor (BRAND.md). */}
          <svg
            data-icon="robot"
            viewBox="0 0 24 24"
            width="24"
            height="24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className="hidden shrink-0 group-hover:block group-data-peek:block"
          >
            <path d="M9 2l3 3 3-3" />
            <rect x="3" y="5" width="18" height="13" rx="3" />
            <circle cx="9" cy="10.5" r="1" fill="currentColor" stroke="none" />
            <circle cx="15" cy="10.5" r="1" fill="currentColor" stroke="none" />
            <path d="M10 14h4" />
            <path d="M12 18v2M8 22h8" />
          </svg>
          {/* The label: always here, folded away in the circle. max-w: a real
              width to shrink from (width: auto can't be animated); it fits the
              longest label ("Chatea con Fluxbot", 209px at 15px; 224px here,
              FLU-108). Folded, it's hidden from screen readers too.
              Inside, the label and the hover text share one grid cell
              (col-start-1 row-start-1): the wider one sets the width, and
              hover only swaps which one is visible. The hover text is always
              hidden from screen readers. */}
          <span
            aria-hidden={pill ? undefined : true}
            className={`overflow-hidden whitespace-nowrap transition-all duration-700 ease-out motion-reduce:transition-none ${
              pill ? "ml-2 max-w-56 opacity-100" : "ml-0 max-w-0 opacity-0"
            }`}
          >
            <span className="grid text-center">
              <span className="col-start-1 row-start-1 group-hover:invisible group-data-peek:invisible">
                {text.launcher}
              </span>
              <span
                aria-hidden="true"
                className="invisible col-start-1 row-start-1 group-hover:visible group-data-peek:visible"
              >
                {text.launcherHover}
              </span>
            </span>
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
