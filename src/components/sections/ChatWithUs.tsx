"use client";
// ChatWithUs: the "Chat with us" button in About (C4, FLU-91). It's the
// studio's WhatsApp link, and opens the Flux chat window instead when the chat
// is up (src/lib/openChat.ts).
// - The link is in the page's HTML, so WhatsApp still works when the chat is
//   down, still loading, or the page's JavaScript hasn't run.
// - Only this small piece runs in the browser: About stays a server component,
//   and nothing here imports the chat window.
// "use client" because it reacts to clicks.
// Tests: About.test.tsx

import type { MouseEvent } from "react";
import { Button } from "@/components/ui/Button";
import { requestOpenChat } from "@/lib/openChat";

interface ChatWithUsProps {
  whatsappUrl: string;
  label: string; // "Chat with us" / "Chatea con nosotros", from the dictionary
}

export function ChatWithUs({ whatsappUrl, label }: ChatWithUsProps) {
  // The link's click (mouse, or Enter from the keyboard) bubbles up to this
  // wrapper after the link's own handler, which leaves links to other sites to
  // the browser. If the chat opened, stop the link from opening WhatsApp.
  // Cmd/Ctrl/Shift/Alt-click means "open this link my way" (new tab, new
  // window, download): leave it to the browser, so it opens WhatsApp.
  function openChatInstead(event: MouseEvent) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return;
    }
    if (requestOpenChat()) event.preventDefault();
  }

  return (
    // contents: the wrapper adds no box of its own, so the button lays out
    // exactly as before.
    <span className="contents" onClick={openChatInstead}>
      <Button href={whatsappUrl}>{label}</Button>
    </span>
  );
}
