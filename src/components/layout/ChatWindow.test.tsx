// Unit tests for ChatWindow (FLU-84, Track C: C1): the header, asking a
// question through POST /api/chat, the "thinking…" state, and errors.
// Opening it from the launcher, lazy loading and focus are tested in
// ChatLauncher.test.tsx.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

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

// A random ID per chat, like crypto.randomUUID() makes.
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Loads the chat window with import(), the way the launcher does, so nothing
// imports it statically (docs/ROADMAP.md, Phase 2 chat).
async function renderChatWindow(locale: "en" | "es" = "en") {
  const { ChatWindow } = await import("./ChatWindow");
  const onClose = vi.fn();
  render(<ChatWindow text={text} locale={locale} onClose={onClose} />);
  return { onClose };
}

// Fake answers from POST /api/chat. Track B hasn't built the route yet
// (FLU-86, FLU-87), so these follow what we expect it to send back:
// - an answer: status 200 with { answer }
// - the per-visitor limit (FLU-87): status 429
// - something else went wrong: status 500
function answerResponse(answer: string) {
  return { ok: true, status: 200, json: async () => ({ answer }) };
}
const limitResponse = { ok: false, status: 429, json: async () => ({}) };
const serverErrorResponse = { ok: false, status: 500, json: async () => ({}) };

// The body of the nth call to fetch, as an object.
function sentBody(fetchMock: ReturnType<typeof vi.fn>, call = 0) {
  const [, options] = fetchMock.mock.calls[call];
  return JSON.parse(options.body);
}

async function ask(question: string) {
  const user = userEvent.setup();
  await user.type(screen.getByRole("textbox"), question);
  await user.click(screen.getByRole("button", { name: "TEST SEND" }));
  return user;
}

describe("ChatWindow", () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  describe("text from the dictionary", () => {
    it("is a dialog with a header that shows the title", async () => {
      await renderChatWindow();
      screen.getByRole("dialog", { name: "TEST TITLE" });
      screen.getByRole("heading", { name: "TEST TITLE" });
    });

    // jsdom doesn't apply CSS, so a broken class name (like two stuck together,
    // "md:bottom-22.5md:h-120") still passes every other test while the real
    // browser opens the window off screen. classList checks each class on its own.
    it("is full screen on phones, and 360px wide 16px above the launcher on desktop", async () => {
      await renderChatWindow();
      const classes = screen.getByRole("dialog").classList;
      for (const name of [
        "fixed",
        "inset-0",
        "md:inset-auto",
        "md:right-6",
        "md:bottom-22.5",
        "md:h-120",
        "md:w-90",
      ]) {
        expect(classes.contains(name), `missing class ${name}`).toBe(true);
      }
    });

    it("doesn't show an 'Online' status", async () => {
      await renderChatWindow();
      expect(screen.queryByText(/online/i)).toBeNull();
    });

    it("shows the close button, input placeholder and Send button", async () => {
      await renderChatWindow();
      screen.getByRole("button", { name: "TEST CLOSE" });
      expect(screen.getByRole("textbox").getAttribute("placeholder")).toBe(
        "TEST PLACEHOLDER",
      );
      screen.getByRole("button", { name: "TEST SEND" });
    });
  });

  describe("asking a question", () => {
    it("sends POST /api/chat with the question, page language and conversation ID", async () => {
      fetchMock.mockResolvedValue(answerResponse("Spin is at 7am."));
      await renderChatWindow("es");

      await ask("When is spin?");

      await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
      const [url, options] = fetchMock.mock.calls[0];
      expect(url).toBe("/api/chat");
      expect(options.method).toBe("POST");
      expect(options.headers).toMatchObject({
        "Content-Type": "application/json",
      });
      const body = sentBody(fetchMock);
      expect(body).toEqual({
        question: "When is spin?",
        pageLanguage: "es",
        conversationId: expect.stringMatching(UUID),
      });
    });

    it("shows the question and then the answer in the message list", async () => {
      fetchMock.mockResolvedValue(answerResponse("Spin is at 7am."));
      await renderChatWindow();

      await ask("When is spin?");

      screen.getByText("When is spin?");
      await screen.findByText("Spin is at 7am.");
    });

    it("keeps the same conversation ID for every question in one chat", async () => {
      fetchMock.mockResolvedValue(answerResponse("Yes."));
      await renderChatWindow();

      await ask("First question");
      await screen.findByText("Yes.");
      await ask("Second question");
      await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));

      expect(sentBody(fetchMock, 1).conversationId).toBe(
        sentBody(fetchMock, 0).conversationId,
      );
    });

    it("sends with Enter from the keyboard", async () => {
      fetchMock.mockResolvedValue(answerResponse("Spin is at 7am."));
      await renderChatWindow();

      await userEvent
        .setup()
        .type(screen.getByRole("textbox"), "When is spin?{Enter}");

      await screen.findByText("Spin is at 7am.");
      expect(sentBody(fetchMock).question).toBe("When is spin?");
    });
  });

  describe("while waiting for the answer", () => {
    it("shows 'thinking…' until the answer arrives", async () => {
      // Hold the answer back until the test lets it through.
      let sendAnswer!: (response: unknown) => void;
      fetchMock.mockReturnValue(
        new Promise((resolve) => {
          sendAnswer = resolve;
        }),
      );
      await renderChatWindow();

      await ask("When is spin?");
      await screen.findByText("TEST THINKING");

      sendAnswer(answerResponse("Spin is at 7am."));

      await screen.findByText("Spin is at 7am.");
      expect(screen.queryByText("TEST THINKING")).toBeNull();
    });
  });

  describe("when something goes wrong", () => {
    it("shows the error message when the request fails", async () => {
      fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));
      await renderChatWindow();

      await ask("When is spin?");

      await screen.findByText("TEST ERROR");
      expect(screen.queryByText("TEST THINKING")).toBeNull();
    });

    it("shows the error message when the server answers with an error", async () => {
      fetchMock.mockResolvedValue(serverErrorResponse);
      await renderChatWindow();

      await ask("When is spin?");

      await screen.findByText("TEST ERROR");
    });

    it("lets the visitor try again after an error", async () => {
      fetchMock
        .mockRejectedValueOnce(new TypeError("Failed to fetch"))
        .mockResolvedValueOnce(answerResponse("Spin is at 7am."));
      await renderChatWindow();

      await ask("When is spin?");
      await screen.findByText("TEST ERROR");

      await ask("When is spin?");

      await screen.findByText("Spin is at 7am.");
      expect(fetchMock).toHaveBeenCalledTimes(2);
    });

    it("shows the limit message when the per-visitor limit refuses (FLU-87)", async () => {
      fetchMock.mockResolvedValue(limitResponse);
      await renderChatWindow();

      await ask("When is spin?");

      await screen.findByText("TEST LIMIT");
      expect(screen.queryByText("TEST ERROR")).toBeNull();
    });
  });

  describe("closing", () => {
    it("calls onClose when the close (×) button is clicked", async () => {
      const { onClose } = await renderChatWindow();
      await userEvent
        .setup()
        .click(screen.getByRole("button", { name: "TEST CLOSE" }));
      expect(onClose).toHaveBeenCalledTimes(1);
    });

    it("calls onClose when Escape is pressed", async () => {
      const { onClose } = await renderChatWindow();
      const user = userEvent.setup();
      await user.click(screen.getByRole("textbox"));
      await user.keyboard("{Escape}");
      expect(onClose).toHaveBeenCalledTimes(1);
    });
  });
});
