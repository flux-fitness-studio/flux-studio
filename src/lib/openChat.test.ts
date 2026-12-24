// Unit tests for requestOpenChat (C4, FLU-91): how a button asks the chat
// launcher to open the chat, and learns whether it did. The whole flow (About's
// "Chat with us" and the launcher) is tested in About.test.tsx.
import { afterEach, describe, expect, it } from "vitest";
import { OPEN_CHAT_EVENT, requestOpenChat } from "./openChat";

describe("requestOpenChat", () => {
  const listeners: EventListener[] = [];

  // Listens like the launcher would, and removes it after each test.
  function listen(listener: EventListener) {
    listeners.push(listener);
    window.addEventListener(OPEN_CHAT_EVENT, listener);
  }

  afterEach(() => {
    for (const listener of listeners.splice(0)) {
      window.removeEventListener(OPEN_CHAT_EVENT, listener);
    }
  });

  it("uses the event name flux:open-chat", () => {
    expect(OPEN_CHAT_EVENT).toBe("flux:open-chat");
  });

  // Checked after the event, not inside the listener: an error thrown in a
  // listener is reported by the browser, not passed back, so it couldn't fail
  // the test. The listener is on window, so hearing it means it was sent there.
  it("sends one cancelable event on window", () => {
    const heard: { type: string; cancelable: boolean }[] = [];
    listen((event) =>
      heard.push({
        type: event.type,
        cancelable: event.cancelable,
      }),
    );

    requestOpenChat();

    expect(heard).toEqual([{ type: "flux:open-chat", cancelable: true }]);
  });

  it("says false when nothing is listening (the launcher isn't up)", () => {
    expect(requestOpenChat()).toBe(false);
  });

  it("says false when a listener hears it but doesn't cancel it", () => {
    listen(() => {});
    expect(requestOpenChat()).toBe(false);
  });

  it("says true when a listener cancels it (the chat opened)", () => {
    listen((event) => event.preventDefault());
    expect(requestOpenChat()).toBe(true);
  });

  it("sends a new event each time, so one answer doesn't stick to the next", () => {
    let cancel = true;
    listen((event) => {
      if (cancel) event.preventDefault();
    });

    expect(requestOpenChat()).toBe(true);
    cancel = false;
    expect(requestOpenChat()).toBe(false);
  });
});
