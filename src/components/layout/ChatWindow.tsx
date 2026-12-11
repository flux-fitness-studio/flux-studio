"use client";
// ChatWindow: the Flux Assistant chat (FLU-84, Track C: C1). Visitors type a
// question and see the answer.
// - Loaded only when the launcher opens it (ChatLauncher). Never import it
//   statically anywhere, or its code ships with every page (docs/ROADMAP.md).
// - 360px wide floating above the launcher on desktop, full screen on phones
// - Black header with the title and a close (×) button; no "Online" status
// - Sends each question to POST /api/chat with the page's language and a
//   random ID for this chat (not linked to a person), and shows "thinking…"
//   while it waits
// - Errors: a friendly message, and the visitor can just send again. A 429
//   means the per-visitor limit refused (FLU-87): show the limit message.
// - Escape closes it from anywhere on the page; opening moves focus to the input
// "use client" because it keeps the conversation and listens for keys.
// Tests: ChatWindow.test.tsx

import { FormEvent, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Heading } from "@/components/ui/Heading";
import type { Dictionary } from "@/lib/i18n";

interface ChatWindowProps {
  text: Dictionary["chat"];
  // "en" or "es": the page the visitor is on. The AI uses it when it can't
  // tell the language of a question (docs/DECISIONS.md, Languages).
  locale: string;
  onClose: () => void;
}

interface Message {
  from: "visitor" | "assistant";
  text: string;
}

// idle: ready for a question. thinking: waiting for the answer.
// error / limit: the last question didn't get an answer.
type Status = "idle" | "thinking" | "error" | "limit";

export function ChatWindow({ text, locale, onClose }: ChatWindowProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [question, setQuestion] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  // One random ID for this chat, made once when the window opens.
  const [conversationId] = useState(() => crypto.randomUUID());
  const inputRef = useRef<HTMLInputElement>(null);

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

  async function send(event: FormEvent) {
    event.preventDefault(); // stay on the page instead of submitting the form
    const asked = question.trim();
    if (!asked || status === "thinking") return;

    setMessages((current) => [...current, { from: "visitor", text: asked }]);
    setQuestion("");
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
      const { answer } = await response.json();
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
    // launcher (26px from the bottom + its 48px height + 16px = 90px).
    <div
      role="dialog"
      aria-label={text.title}
      className="fixed inset-0 z-30 flex flex-col bg-brand-white text-brand-black md:inset-auto md:right-6 md:bottom-22.5 md:h-120 md:max-h-[calc(100vh-8rem)] md:w-90 md:overflow-hidden md:rounded-2xl md:border md:border-brand-sand md:shadow-xl"
    >
      <div className="flex items-center justify-between gap-4 bg-brand-black px-5 py-3 text-brand-white">
        <Heading level={3}>{text.title}</Heading>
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
        {messages.map((message, index) => (
          <p
            key={index}
            className={
              message.from === "visitor"
                ? "max-w-4/5 self-end rounded-2xl bg-brand-black px-4 py-2 text-brand-white"
                : "max-w-4/5 self-start rounded-2xl bg-brand-sand px-4 py-2"
            }
          >
            {message.text}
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
    </div>
  );
}
