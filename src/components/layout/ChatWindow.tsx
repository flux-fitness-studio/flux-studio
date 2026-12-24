"use client";
// ChatWindow: the Flux Assistant chat (FLU-84, Track C: C1). Visitors type a
// question and see the answer.
// - Loaded only when the launcher opens it (ChatLauncher). Never import it
//   statically anywhere, or its code ships with every page (docs/ROADMAP.md).
// - 360px wide floating above the launcher on desktop, full screen on phones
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
// - Escape closes it from anywhere on the page; opening moves focus to the input
// - On phones it covers the screen, so it acts as a modal: the page behind is
//   inert (out of reach for Tab and screen readers), Tab wraps inside the
//   window, and the page behind can't scroll. On desktop the page stays usable.
// "use client" because it keeps the conversation and listens for keys.
// Tests: ChatWindow.test.tsx

import {
  FormEvent,
  KeyboardEvent as ReactKeyboardEvent,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import type { Dictionary } from "@/lib/i18n";
import { linkHref, splitAnswer } from "@/lib/chatLinks";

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
// window is full screen.
const DESKTOP = "(min-width: 48rem)";

// Is the window full screen right now? Follows the screen size, so turning a
// tablet sideways switches between the two. No matchMedia (very old browsers):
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
  // Links the AI notice to the dialog (aria-describedby below).
  const noticeId = useId();
  // The chat only shows in the browser (ChatLauncher loads it with ssr: false),
  // so the server answer (false) is never used.
  const fullScreen = useSyncExternalStore(
    subscribeToScreen,
    isFullScreen,
    () => false,
  );

  // Opening the chat puts the cursor in the input, ready to type.
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  // Escape closes the chat wherever focus is on the page.
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  // Full screen (phones): the page behind is out of reach and can't scroll,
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

  // Full screen (phones): Tab from the last control goes back to the first,
  // and Shift+Tab from the first goes to the last, so focus stays inside.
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
    if (event.shiftKey && document.activeElement === first) {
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

  return (
    // Phones: the whole screen. Desktop: 360px wide (w-90), 16px above the
    // launcher (30px from the bottom + its 56px height + 16px = 102px).
    <div
      ref={dialogRef}
      role="dialog"
      aria-label={text.title}
      // The AI notice is the dialog's description: screen readers read it
      // with the title when the chat opens, even though focus goes straight
      // to the input.
      aria-describedby={noticeId}
      aria-modal={fullScreen || undefined}
      onKeyDown={keepTabInside}
      className="fixed inset-0 z-30 flex flex-col bg-brand-white text-brand-black md:inset-auto md:right-6 md:bottom-25.5 md:h-120 md:max-h-[calc(100vh-8rem)] md:w-90 md:overflow-hidden md:rounded-2xl md:border md:border-brand-sand md:shadow-xl"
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

      {/* aria-live: screen readers read new answers and messages out loud. */}
      <div
        aria-live="polite"
        className="flex flex-1 flex-col gap-3 overflow-y-auto px-5 py-4"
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
            // instead of spilling out of the bubble.
            className={
              message.from === "visitor"
                ? "max-w-4/5 self-end rounded-2xl bg-brand-black px-4 py-2 wrap-break-word text-brand-white"
                : "max-w-4/5 self-start rounded-2xl bg-brand-sand px-4 py-2 wrap-break-word"
            }
          >
            {message.from === "assistant"
              ? renderAnswer(message.text, text.links, whatsappUrl)
              : message.text}
          </p>
        ))}
        {status === "thinking" && (
          <p className="self-start italic">{text.thinking}</p>
        )}
        {status === "error" && <p className="self-start">{text.error}</p>}
        {status === "limit" && <p className="self-start">{text.limit}</p>}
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
        <p id={noticeId} className="text-center text-label text-brand-black/70">
          {text.aiNotice}
        </p>
        {/* Privacy (FLU-93): saved for 90 days, and where to read more. Same
            tab, like every link inside the site; closes the chat on the way. */}
        <p className="text-center text-xs text-brand-black/60">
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
  );
}
