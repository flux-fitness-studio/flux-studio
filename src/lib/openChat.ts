// Opening the chat from anywhere on the page (C4, FLU-91), without importing
// the chat window (it must stay lazy-loaded, docs/ROADMAP.md).
// - A button (like "Chat with us" in About) calls requestOpenChat().
// - ChatLauncher listens for OPEN_CHAT_EVENT, but only while the chat is up.
//   It opens the chat window and cancels the event to say "done".
// - Nobody listening (the engine is down, its health check hasn't answered, or
//   the launcher isn't on the page): the event isn't cancelled, so the button
//   does its usual thing instead (About: opens WhatsApp).
// Tests: About.test.tsx

export const OPEN_CHAT_EVENT = "flux:open-chat";

// Asks the chat launcher to open the chat. True if it did.
export function requestOpenChat(): boolean {
  // cancelable: lets the launcher answer "opened" with preventDefault().
  // dispatchEvent returns false when it was cancelled.
  const event = new Event(OPEN_CHAT_EVENT, { cancelable: true });
  return !window.dispatchEvent(event);
}
