// Unit tests for ChatLauncher (FLU-84, Track C: C1): the floating "Chat with
// Flux" button that lazy-loads the chat window, and opening and closing it
// with the mouse and the keyboard.
// The chat window's own behavior (sending, "thinking…", errors) is tested in
// ChatWindow.test.tsx.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ChatLauncher } from "./ChatLauncher";

// Counts how many times the chat window's code is loaded. vi.mock runs this
// the first time anything imports ./ChatWindow, so a static import in
// ChatLauncher would load it before anyone clicks.
// vi.hoisted: vi.mock is moved to the top of the file, so the counter has to be too.
const chatWindowLoads = vi.hoisted(() => ({ count: 0 }));
vi.mock("./ChatWindow", async (importOriginal) => {
  chatWindowLoads.count += 1;
  return importOriginal();
});

// Fake text, so a label typed straight into the component can't pass the tests
// (CONTRIBUTING.md, "Text").
const text = {
  launcher: "TEST LAUNCHER",
  title: "TEST TITLE",
  close: "TEST CLOSE",
  placeholder: "TEST PLACEHOLDER",
  send: "TEST SEND",
  thinking: "TEST THINKING",
  error: "TEST ERROR",
  limit: "TEST LIMIT",
};

function getLauncher() {
  return screen.getByRole("button", { name: "TEST LAUNCHER" });
}

// The chat window is a dialog named by its header.
function findChatWindow() {
  return screen.findByRole("dialog", { name: "TEST TITLE" });
}

describe("ChatLauncher", () => {
  beforeEach(() => {
    // The chat window may ask the server for answers; these tests never send.
    vi.stubGlobal("fetch", vi.fn());
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("shows the launcher with its dictionary label, and no chat window yet", () => {
    render(<ChatLauncher text={text} locale="en" />);
    getLauncher();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("doesn't load the chat window's code until the launcher is clicked", async () => {
    // Start from a fresh set of modules, so this test sees ChatLauncher's own
    // imports even if another test already loaded the chat window.
    vi.resetModules();
    chatWindowLoads.count = 0;
    const { ChatLauncher: FreshLauncher } = await import("./ChatLauncher");

    render(<FreshLauncher text={text} locale="en" />);
    expect(chatWindowLoads.count).toBe(0);

    await userEvent.setup().click(getLauncher());
    await findChatWindow();
    expect(chatWindowLoads.count).toBe(1);
  });

  it("opens the chat window when the launcher is clicked", async () => {
    render(<ChatLauncher text={text} locale="en" />);
    await userEvent.setup().click(getLauncher());
    await findChatWindow();
  });

  it("reaches the launcher with Tab and opens the chat window with Enter", async () => {
    const user = userEvent.setup();
    render(<ChatLauncher text={text} locale="en" />);

    await user.tab();
    expect(document.activeElement).toBe(getLauncher());

    await user.keyboard("{Enter}");
    await findChatWindow();
  });

  it("moves focus into the question input when it opens", async () => {
    render(<ChatLauncher text={text} locale="en" />);
    await userEvent.setup().click(getLauncher());

    const input = await screen.findByRole("textbox");
    await waitFor(() => expect(document.activeElement).toBe(input));
  });

  it("reaches every control in the chat window with Tab", async () => {
    const user = userEvent.setup();
    render(<ChatLauncher text={text} locale="en" />);
    await user.click(getLauncher());
    const input = await screen.findByRole("textbox");

    // Type a question first, in case Send is only enabled when there's one.
    await user.type(input, "When is spin?");

    // Press Tab a few times and remember everything that got focus.
    const reached = new Set<Element | null>();
    for (let i = 0; i < 6; i++) {
      await user.tab();
      reached.add(document.activeElement);
    }

    expect(reached).toContain(
      screen.getByRole("button", { name: "TEST CLOSE" }),
    );
    expect(reached).toContain(input);
    expect(reached).toContain(
      screen.getByRole("button", { name: "TEST SEND" }),
    );
  });

  it("closes with Escape and returns focus to the launcher", async () => {
    const user = userEvent.setup();
    render(<ChatLauncher text={text} locale="en" />);
    await user.click(getLauncher());
    await findChatWindow();

    await user.keyboard("{Escape}");

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(document.activeElement).toBe(getLauncher());
  });

  it("closes with the close (×) button and returns focus to the launcher", async () => {
    const user = userEvent.setup();
    render(<ChatLauncher text={text} locale="en" />);
    await user.click(getLauncher());
    await findChatWindow();

    await user.click(screen.getByRole("button", { name: "TEST CLOSE" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(document.activeElement).toBe(getLauncher());
  });
});
