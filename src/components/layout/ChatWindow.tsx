"use client";
// ChatWindow: the Flux Assistant chat (FLU-84, Track C: C1). Visitors type a
// question and see the answer.
// - Loaded only when the launcher opens it (ChatLauncher). Never import it
//   statically anywhere, or its code ships with every page (docs/ROADMAP.md).
// - 360px wide floating above the launcher on desktop (unchanged in FLU-123)
// - Phones (FLU-123, Kanami's iPhone screenshots): a floating rounded sheet
//   over a dimmed page (black at 40%), not the whole screen, so it feels like
//   a chat opening rather than a new page. It fits inside the part of the
//   screen the visitor can see (useVisualViewport.ts): when the keyboard
//   opens, the header and × stay at the top, the messages scroll in the
//   middle and the input sits just above the keyboard, with smaller margins
//   around it. Without visualViewport it keeps its plain CSS position.
// - Black header with the title (brand label style, like the Footer's column
//   titles) and a close (×) button; no "Online" status
// - Sends each question to POST /api/chat with the page's language and a
//   random ID for this chat (not linked to a person), and shows "thinking…"
//   while it waits
// - Errors: a friendly message, and the visitor can just send again. A 429
//   means the per-visitor limit refused (FLU-87): show the limit message.
// - Only a text answer is shown. Any other reply (Track B's format isn't
//   final) shows the error message instead of breaking the page.
// - Opens with a greeting and two quick replies (Schedule, Pricing) under it
//   (C4, FLU-91; Classes was removed in FLU-108, before the Classes page
//   existed. FLU-118 added the page; bringing the chip back is its own change).
//   A quick reply sends its label as a question, like typing it, so the
//   answer comes from the answer engine.
// - A quiet line under the text box says it's an AI that can make mistakes
//   (the greeting doesn't say so). It's also the dialog's description, so
//   screen readers read it when the chat opens.
// - Under it, the privacy line (FLU-93, docs/DECISIONS.md 2026-12-14):
//   questions are saved for 90 days, with a link to the Privacy page.
//   Following the link closes the chat, so it doesn't stay open over the
//   Privacy page (the launcher stays on screen between pages). All this text comes from the dictionaries,
//   never from the AI (docs/DECISIONS.md, Languages).
// - Escape closes it from anywhere on the page. Opening moves focus to the
//   input on desktop. On phones and touch screens it moves focus to the
//   window itself instead, so the keyboard doesn't pop up over the greeting
//   and quick replies before the visitor taps the input (FLU-123).
// - The messages scroll to the newest one when a question, "Thinking…" or
//   an answer arrives, and when the keyboard changes the space. Scrolling
//   past the end doesn't scroll the page behind (overscroll-contain).
// - On phones it acts as a modal: the page behind is inert (out of reach for
//   Tab and screen readers), Tab wraps inside the window, and the page
//   behind can't scroll. On desktop the page stays usable.
// - Chat text is 17px on phones (the page's 20px body text was too big for
//   bubbles) and stays the body size on desktop. Line breaks in answers are
//   kept (whitespace-pre-line).
// "use client" because it keeps the conversation and listens for keys.
// Tests: ChatWindow.test.tsx

import {
  FormEvent,
  KeyboardEvent as ReactKeyboardEvent,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import type { Dictionary } from "@/lib/i18n";
import { linkHref, splitAnswer } from "@/lib/chatLinks";
import { useVisualViewport } from "./useVisualViewport";

interface ChatWindowProps {
  text: Dictionary["chat"];
  // "en" or "es": the page the visitor is on. The AI uses it when it can't
  // tell the language of a question (docs/DECISIONS.md, Languages).
  locale: string;
  // The studio's WhatsApp chat (wa.me/…), for [whatsapp] in Fluxbot's answers
  // (FLU-115). Missing when Studio details isn't published: "WhatsApp" then
  // shows as plain text.
  whatsappUrl?: string | null;
  onClose: () => void;
}

interface Message {
  from: "visitor" | "assistant";
  text: string;
}

// idle: ready for a question. thinking: waiting for the answer.
// error / limit: the last question didn't get an answer.
type Status = "idle" | "thinking" | "error" | "limit";

// Desktop starts at Tailwind's md breakpoint (48rem = 768px). Below it, the
// window is the phone sheet: a modal over the dimmed page (FLU-123).
const DESKTOP = "(min-width: 48rem)";

// Is the window the phone sheet right now? (Named before FLU-123, when phones
// got the whole screen.) Follows the screen size, so turning a tablet
// sideways switches between the two. No matchMedia (very old browsers):
// treated as desktop, where nothing is locked.
function isFullScreen(): boolean {
  if (typeof window.matchMedia !== "function") return false;
  return !window.matchMedia(DESKTOP).matches;
}
function subscribeToScreen(onChange: () => void) {
  if (typeof window.matchMedia !== "function") return () => {};
  const query = window.matchMedia(DESKTOP);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

// A touch screen (no precise mouse), like a tablet wider than 768px.
function isTouchScreen(): boolean {
  if (typeof window.matchMedia !== "function") return false;
  return window.matchMedia("(pointer: coarse)").matches;
}

// The sheet's distance from the visible area's top and bottom on phones, in
// px: 56px at the top (the dimmed page shows above it) and 12px at the
// bottom, like the plain classes top-14 and bottom-3. With the keyboard open,
// 8px each, so the messages get as much room as possible.
const SHEET_MARGINS = { top: 56, bottom: 12 };
const KEYBOARD_MARGINS = { top: 8, bottom: 8 };

// Makes everything on the page except the chat window inert: no focus, no
// clicks, and hidden from screen readers. Walks up from the window to <body>,
// marking the elements beside it at each level. Returns a function that undoes
// it (only for the elements it marked).
function makeRestOfPageInert(dialog: HTMLElement): () => void {
  const marked: Element[] = [];
  let element: HTMLElement = dialog;
  while (element.parentElement && element !== document.body) {
    for (const sibling of Array.from(element.parentElement.children)) {
      if (sibling !== element && !sibling.hasAttribute("inert")) {
        sibling.setAttribute("inert", "");
        marked.push(sibling);
      }
    }
    element = element.parentElement;
  }
  return () => marked.forEach((sibling) => sibling.removeAttribute("inert"));
}

// The answer from POST /api/chat, if the reply is { answer: "some text" }.
// Anything else (no answer, not text, not an object) gives undefined.
function readAnswer(reply: unknown): string | undefined {
  if (typeof reply !== "object" || reply === null || !("answer" in reply)) {
    return undefined;
  }
  return typeof reply.answer === "string" ? reply.answer : undefined;
}

// Fluxbot's answer with its link codes ([schedule], [plans], [whatsapp])
// swapped for labelled links (FLU-115, src/lib/chatLinks.ts). Links open in a
// new tab, like every Fitco link (src/lib/site.ts). With no WhatsApp link,
// "WhatsApp" stays plain text.
function renderAnswer(
  answer: string,
  labels: Dictionary["chat"]["links"],
  whatsappUrl: string | null | undefined,
) {
  return splitAnswer(answer).map((part, index) => {
    if (part.type === "text") return part.text;
    const href = linkHref(part.key, whatsappUrl);
    const label = labels[part.key];
    if (!href) return label;
    return (
      <a
        key={index}
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="font-semibold underline underline-offset-2"
      >
        {label}
      </a>
    );
  });
}

export function ChatWindow({
  text,
  locale,
  whatsappUrl,
  onClose,
}: ChatWindowProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [question, setQuestion] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  // One random ID for this chat, made once when the window opens.
  const [conversationId] = useState(() => crypto.randomUUID());
  const inputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  // Links the AI notice to the dialog (aria-describedby below).
  const noticeId = useId();
  // The chat only shows in the browser (ChatLauncher loads it with ssr: false),
  // so the server answer (false) is never used.
  const fullScreen = useSyncExternalStore(
    subscribeToScreen,
    isFullScreen,
    () => false,
  );
  // Phones: the part of the screen the visitor can see, above the keyboard.
  // null on desktop, or without visualViewport.
  const visible = useVisualViewport(fullScreen);
  const visibleTop = visible?.top;
  const visibleHeight = visible?.height;
  const keyboardOpen = visible?.keyboardOpen ?? false;

  // Opening the chat: on desktop, the cursor goes in the input, ready to type.
  // On phones and touch screens, focus goes to the window instead, so the
  // keyboard stays down until the visitor taps the input.
  useEffect(() => {
    if (isFullScreen() || isTouchScreen()) {
      dialogRef.current?.focus();
    } else {
      inputRef.current?.focus();
    }
  }, []);

  // Phones: fit the sheet inside the visible area. Only the two measured
  // numbers are set here, as CSS variables; the classes below use them
  // (top-(--chat-top), h-(--chat-height)).
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || visibleTop === undefined || visibleHeight === undefined) {
      return;
    }
    const margins = keyboardOpen ? KEYBOARD_MARGINS : SHEET_MARGINS;
    dialog.style.setProperty("--chat-top", `${visibleTop + margins.top}px`);
    dialog.style.setProperty(
      "--chat-height",
      `${visibleHeight - margins.top - margins.bottom}px`,
    );
  }, [visibleTop, visibleHeight, keyboardOpen]);

  // Show the newest message: after a question, "Thinking…", an answer, an
  // error, and when the keyboard opens or closes.
  useEffect(() => {
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [messages.length, status, visibleHeight]);

  // The list also changes size on its own: the sheet's height slides for
  // 200ms when the keyboard opens, and phones turn sideways. Stay at the
  // newest message while it does. (No ResizeObserver in very old browsers.)
  useEffect(() => {
    const list = listRef.current;
    if (!list || typeof ResizeObserver !== "function") return;
    const observer = new ResizeObserver(() => {
      list.scrollTop = list.scrollHeight;
    });
    observer.observe(list);
    return () => observer.disconnect();
  }, []);

  // Escape closes the chat wherever focus is on the page.
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  // Phones (the sheet): the page behind is out of reach and can't scroll,
  // until the window closes or the screen gets wide enough for desktop.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!fullScreen || !dialog) return;
    const giveBackPage = makeRestOfPageInert(dialog);
    const html = document.documentElement;
    html.classList.add("overflow-hidden");
    return () => {
      giveBackPage();
      html.classList.remove("overflow-hidden");
    };
  }, [fullScreen]);

  // Phones (the sheet): Tab from the last control goes back to the first,
  // and Shift+Tab from the first goes to the last, so focus stays inside.
  // Focus on the window itself (where it starts on phones) counts as before
  // the first control: Shift+Tab from there goes to the last one too, instead
  // of leaving the chat for the browser's address bar.
  function keepTabInside(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (!fullScreen || event.key !== "Tab") return;
    const controls = Array.from(
      event.currentTarget.querySelectorAll<HTMLElement>(
        "button:not([disabled]), input:not([disabled]), a[href]",
      ),
    );
    const first = controls[0];
    const last = controls[controls.length - 1];
    if (!first || !last) return;
    const atStart =
      document.activeElement === first ||
      document.activeElement === event.currentTarget;
    if (event.shiftKey && atStart) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  // The typed question, sent with Send or Enter.
  function send(event: FormEvent) {
    event.preventDefault(); // stay on the page instead of submitting the form
    const asked = question.trim();
    if (!asked || status === "thinking") return;
    setQuestion("");
    void ask(asked);
  }

  // Sends a question (typed, or a quick reply's label) to POST /api/chat and
  // shows it, then the answer.
  async function ask(asked: string) {
    if (status === "thinking") return; // one question at a time
    setMessages((current) => [...current, { from: "visitor", text: asked }]);
    setStatus("thinking");

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: asked,
          pageLanguage: locale,
          conversationId,
        }),
      });
      if (response.status === 429) {
        setStatus("limit");
        return;
      }
      if (!response.ok) {
        setStatus("error");
        return;
      }
      const answer = readAnswer((await response.json()) as unknown);
      if (answer === undefined) {
        setStatus("error");
        return;
      }
      setMessages((current) => [
        ...current,
        { from: "assistant", text: answer },
      ]);
      setStatus("idle");
    } catch {
      // No connection, or the server sent back something that isn't JSON.
      setStatus("error");
    }
  }

  // Phones: where the sheet sits. Measured (visible area) or, without
  // visualViewport, 12px from the sides and bottom and 56px from the top.
  // Narrower margins while the keyboard is open.
  const sheetPosition = visible
    ? `top-(--chat-top) h-(--chat-height) ${keyboardOpen ? "inset-x-2" : "inset-x-3"}`
    : "inset-x-3 top-14 bottom-3";

  return (
    <>
      {/* Phones: the page behind, dimmed. Decoration only (the page is
          already inert while the chat is open). */}
      {fullScreen && (
        <div
          data-chat-backdrop
          aria-hidden="true"
          className="fixed inset-0 z-30 bg-brand-black/40 md:hidden"
        />
      )}
      {/* Phones: a floating rounded sheet. Desktop: 360px wide (w-90), 16px
        above the launcher (30px from the bottom + its 56px height + 16px =
        102px). The md: classes undo the phone ones, so desktop is unchanged. */}
      <div
        ref={dialogRef}
        role="dialog"
        aria-label={text.title}
        // The AI notice is the dialog's description: screen readers read it
        // with the title when the chat opens, even though focus skips it (to
        // the input on desktop, to the window on phones).
        aria-describedby={noticeId}
        aria-modal={fullScreen || undefined}
        // Focusable from code only (phones get focus here on opening).
        tabIndex={-1}
        onKeyDown={keepTabInside}
        className={`fixed ${sheetPosition} z-30 flex flex-col overflow-hidden rounded-2xl border border-brand-black/15 bg-brand-white text-brand-black shadow-2xl outline-none transition-[top,height,left,right] duration-200 ease-out motion-reduce:transition-none md:inset-auto md:right-6 md:bottom-25.5 md:h-120 md:max-h-[calc(100vh-8rem)] md:w-90 md:overflow-hidden md:rounded-2xl md:border md:border-brand-sand md:shadow-xl md:transition-none`}
      >
        <div className="flex items-center justify-between gap-4 bg-brand-black px-5 py-3 text-brand-white">
          {/* Brand "Labels" style (docs/BRAND.md), like the Footer's column
            titles on black: the serif heading font is for page sections. */}
          <h2 className="text-label md:text-label-lg tracking-label font-bold uppercase">
            {text.title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={text.close}
            className="flex size-11 items-center justify-center rounded-full hover:bg-brand-white/10 focus-visible:outline-2 focus-visible:outline-brand-white"
          >
            <svg
              viewBox="0 0 16 16"
              width="16"
              height="16"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <path d="M3 3l10 10M13 3L3 13" />
            </svg>
          </button>
        </div>

        {/* aria-live: screen readers read new answers and messages out loud.
          17px chat text on phones; the body size on desktop, as before. */}
        <div
          ref={listRef}
          aria-live="polite"
          className="flex flex-1 flex-col gap-3 overflow-y-auto overscroll-contain px-5 py-4 text-[17px]/snug md:text-body-lg"
        >
          {/* The greeting: fixed text from the dictionary, styled like an
            answer. */}
          <p className="max-w-4/5 self-start rounded-2xl bg-brand-sand px-4 py-2">
            {text.greeting}
          </p>
          {/* Quick replies: outlined, so they read as suggestions next to the
            filled Send button. They wrap onto two lines in the narrow window. */}
          <div className="flex flex-wrap gap-2">
            {[text.chips.schedule, text.chips.pricing].map((label) => (
              <Button
                key={label}
                variant="secondary"
                // 44px on phones, so they sit lighter next to the greeting;
                // desktop keeps the normal 48px.
                size={fullScreen ? "small" : "normal"}
                type="button"
                onClick={() => void ask(label)}
              >
                {label}
              </Button>
            ))}
          </div>
          {messages.map((message, index) => (
            <p
              key={index}
              // wrap-break-word: a long word (like a web address) wraps
              // instead of spilling out of the bubble. whitespace-pre-line:
              // a line break in an answer stays a line break.
              className={
                message.from === "visitor"
                  ? "max-w-4/5 self-end rounded-2xl bg-brand-black px-4 py-2 wrap-break-word whitespace-pre-line text-brand-white"
                  : "max-w-4/5 self-start rounded-2xl bg-brand-sand px-4 py-2 wrap-break-word whitespace-pre-line"
              }
            >
              {message.from === "assistant"
                ? renderAnswer(message.text, text.links, whatsappUrl)
                : message.text}
            </p>
          ))}
          {/* Waiting: a pale bubble where the answer will be. */}
          {status === "thinking" && (
            <p
              data-chat-notice="thinking"
              className="self-start rounded-2xl bg-brand-sand/50 px-4 py-2 italic"
            >
              {text.thinking}
            </p>
          )}
          {/* Error or limit: an outlined bubble, so it reads as a note from
            the chat, not an answer. */}
          {(status === "error" || status === "limit") && (
            <p
              data-chat-notice={status}
              className="max-w-4/5 self-start rounded-2xl border border-brand-sand px-4 py-2"
            >
              {status === "error" ? text.error : text.limit}
            </p>
          )}
        </div>

        <form
          onSubmit={send}
          className="flex items-center gap-2 border-t border-brand-sand px-4 py-3"
        >
          <input
            ref={inputRef}
            type="text"
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            placeholder={text.placeholder}
            aria-label={text.placeholder}
            className="min-h-12 min-w-0 flex-1 rounded-full border border-brand-sand px-4 focus-visible:outline-2 focus-visible:outline-brand-black"
          />
          <Button type="submit">{text.send}</Button>
        </form>
        {/* Two small lines under the text box. They don't fit on one line in
          the 360px window, so they stack. */}
        <div className="flex flex-col gap-1 px-4 pb-3">
          {/* It's an AI: the greeting doesn't say so. */}
          <p
            id={noticeId}
            className="text-center text-label leading-snug text-balance text-brand-black/70"
          >
            {text.aiNotice}
          </p>
          {/* Privacy (FLU-93): saved for 90 days, and where to read more. Same
            tab, like every link inside the site; closes the chat on the way. */}
          {/* 14px on phones (12px Cormorant was hard to read), 12px on
            desktop as before. */}
          <p className="text-center text-label text-brand-black/60 md:text-xs">
            {text.privacy.saved} ·{" "}
            <Link
              href={`/${locale}/privacy`}
              onClick={onClose}
              className="underline"
            >
              {text.privacy.link}
            </Link>
          </p>
        </div>
      </div>
    </>
  );
}
