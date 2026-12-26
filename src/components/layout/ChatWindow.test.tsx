// Unit tests for ChatWindow (FLU-84, Track C: C1): the header, asking a
// question through POST /api/chat, the "thinking…" state, and errors. Plus C4
// (FLU-91): the greeting, the line saying it's an AI, and the quick replies
// (two since FLU-108: Schedule and Pricing, no Classes). Plus FLU-93: the privacy line with its link to the Privacy page.
// Plus FLU-123: on phones a floating sheet that fits above the keyboard
// (visualViewport), no keyboard on opening, scrolling to the newest message,
// and chat-sized text; desktop unchanged.
// Opening it from the launcher, lazy loading and focus are tested in
// ChatLauncher.test.tsx.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { fitcoPackagesUrl, fitcoScheduleUrl } from "@/lib/site";

// Fake text, so a label typed straight into the component can't pass the tests
// (CONTRIBUTING.md, "Text").
const text = {
  launcher: "TEST LAUNCHER",
  launcherHover: "TEST LAUNCHER HOVER",
  title: "TEST TITLE",
  close: "TEST CLOSE",
  placeholder: "TEST PLACEHOLDER",
  send: "TEST SEND",
  thinking: "TEST THINKING",
  error: "TEST ERROR",
  limit: "TEST LIMIT",
  greeting: "TEST GREETING",
  aiNotice: "TEST AI NOTICE",
  chips: {
    schedule: "TEST CHIP SCHEDULE",
    pricing: "TEST CHIP PRICING",
    // FLU-108 removed the Classes quick reply (before FLU-118 added the
    // Classes page; bringing it back would be its own change).
    // Kept here on purpose: the window must not show it, even if a
    // dictionary still had it.
    classes: "TEST CHIP CLASSES",
  },
  links: {
    schedule: "TEST LINK SCHEDULE",
    plans: "TEST LINK PLANS",
    whatsapp: "TEST LINK WHATSAPP",
  },
  privacy: {
    saved: "TEST SAVED",
    link: "TEST PRIVACY LINK",
  },
};

// A random ID per chat, like crypto.randomUUID() makes.
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Loads the chat window with import(), the way the launcher does, so nothing
// imports it statically (docs/ROADMAP.md, Phase 2 chat).
async function renderChatWindow(
  locale: "en" | "es" = "en",
  whatsappUrl: string | null = "https://wa.me/521112223333",
) {
  const { ChatWindow } = await import("./ChatWindow");
  const onClose = vi.fn();
  render(
    <ChatWindow
      text={text}
      locale={locale}
      whatsappUrl={whatsappUrl}
      onClose={onClose}
    />,
  );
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

// Pretends the screen is phone-sized or desktop-sized. jsdom has no
// matchMedia, so the chat window asks this fake instead. Phones are narrower
// than Tailwind's md breakpoint (48rem = 768px).
// touch: a touch screen (pointer: coarse), like a tablet.
function stubScreen(size: "phone" | "desktop", { touch = false } = {}) {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches:
      (query === "(min-width: 48rem)" && size === "desktop") ||
      (query === "(pointer: coarse)" && touch),
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
}

// A fake window.visualViewport (jsdom has none): the visible part of the
// screen. move() is what a phone does when the keyboard opens or closes.
// pageHeight: the page's own height (documentElement.clientHeight), which
// the keyboard doesn't change on iOS.
function stubVisualViewport(height: number, offsetTop = 0, pageHeight = 800) {
  const viewport = Object.assign(new EventTarget(), { height, offsetTop });
  vi.stubGlobal("visualViewport", viewport);
  Object.defineProperty(document.documentElement, "clientHeight", {
    configurable: true,
    get: () => pageHeight,
  });
  return {
    move(next: { height: number; offsetTop: number }) {
      Object.assign(viewport, next);
      act(() => {
        viewport.dispatchEvent(new Event("resize"));
      });
    },
  };
}

// The chat window with a bit of page behind it (a link and a button), like the
// real site, so tests can check that focus and screen readers stay out of it.
async function renderChatWindowOverPage() {
  const { ChatWindow } = await import("./ChatWindow");
  const view = render(
    <>
      <main>
        <a href="#schedule">PAGE LINK</a>
        <button type="button">PAGE BUTTON</button>
      </main>
      <ChatWindow text={text} locale="en" onClose={vi.fn()} />
    </>,
  );
  return {
    ...view,
    page: screen.getByRole("main", { hidden: true }),
    pageControls: [
      screen.getByText("PAGE LINK"),
      screen.getByText("PAGE BUTTON"),
    ],
  };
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
    // stubVisualViewport's page height.
    delete (document.documentElement as { clientHeight?: number }).clientHeight;
  });

  describe("text from the dictionary", () => {
    it("is a dialog with a header that shows the title", async () => {
      await renderChatWindow();
      screen.getByRole("dialog", { name: "TEST TITLE" });
      screen.getByRole("heading", { name: "TEST TITLE" });
    });

    // The title sits in a small black bar, like the Footer's column titles, so
    // it uses the brand "Labels" style (docs/BRAND.md): Cormorant bold, all
    // caps, 14px / 15px, 0.2em spacing. Not the big serif heading font, which
    // is for page sections and cards.
    it("shows the title in the brand label style, not the serif heading font", async () => {
      await renderChatWindow();
      const title = screen.getByRole("heading", { name: "TEST TITLE" });
      for (const name of [
        "text-label",
        "md:text-label-lg",
        "tracking-label",
        "font-bold",
        "uppercase",
      ]) {
        expect(title.classList.contains(name), `missing class ${name}`).toBe(
          true,
        );
      }
      expect(title.className).not.toContain("font-heading");
      expect(title.className).not.toContain("text-heading");
    });

    // jsdom doesn't apply CSS, so a broken class name (like two stuck together,
    // "md:bottom-22.5md:h-120") still passes every other test while the real
    // browser opens the window off screen. classList checks each class on its own.
    it("floats as a sheet on phones, and is 360px wide 16px above the launcher on desktop", async () => {
      await renderChatWindow();
      const classes = screen.getByRole("dialog").classList;
      // Not the whole screen on phones any more (FLU-123).
      expect(classes.contains("inset-0")).toBe(false);
      for (const name of [
        "fixed",
        "inset-x-3",
        "top-14",
        "bottom-3",
        "rounded-2xl",
        // Desktop, unchanged:
        "md:inset-auto",
        "md:right-6",
        // 16px above the launcher: 30px from the bottom + 56px tall + 16px = 102px
        "md:bottom-25.5",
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

  // C4 (FLU-91): a warm greeting, quick replies under it, and a line saying
  // it's an AI (the greeting no longer does). All text from the dictionary
  // (docs/DECISIONS.md, Languages), never from the AI.
  describe("greeting, AI notice and quick replies (C4, FLU-91)", () => {
    const chipLabels = ["TEST CHIP SCHEDULE", "TEST CHIP PRICING"];

    // Is b after a in the page?
    function comesAfter(a: Node, b: Node) {
      return Boolean(
        a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING,
      );
    }

    it("opens with the greeting from the dictionary as the first message", async () => {
      await renderChatWindow();
      const greeting = screen.getByText("TEST GREETING");
      // In the message list, styled like the assistant's answers.
      expect(greeting.closest("[aria-live]")).not.toBeNull();
      expect(greeting.classList.contains("bg-brand-sand")).toBe(true);
      expect(greeting.classList.contains("self-start")).toBe(true);
      // Fixed text: nothing was asked to say it.
      expect(fetchMock).not.toHaveBeenCalled();
    });

    // The greeting no longer says it's an AI, so this line does. It sits
    // under the text box, where the privacy line will go too (FLU-93,
    // docs/DECISIONS.md: "It can share the line with the 'AI can be wrong'
    // note").
    it("says it's an AI, in a line under the text box", async () => {
      await renderChatWindow();
      const notice = screen.getByText("TEST AI NOTICE");
      expect(screen.getByRole("dialog").contains(notice)).toBe(true);
      expect(comesAfter(screen.getByRole("textbox"), notice)).toBe(true);
      expect(
        comesAfter(screen.getByRole("button", { name: "TEST SEND" }), notice),
      ).toBe(true);
    });

    // Focus skips the line when the chat opens (to the input on desktop, to
    // the window on phones), so a screen reader wouldn't reach it. As the dialog's description, it's read out
    // with the dialog's name when the chat opens.
    it("makes the AI notice the dialog's description, so screen readers read it on opening", async () => {
      await renderChatWindow();
      const dialog = screen.getByRole("dialog", {
        name: "TEST TITLE",
        description: "TEST AI NOTICE",
      });
      const noticeId = dialog.getAttribute("aria-describedby");
      expect(noticeId).toBeTruthy();
      expect(document.getElementById(noticeId!)?.textContent).toBe(
        "TEST AI NOTICE",
      );
    });

    // FLU-108: two quick replies, Schedule and Pricing. No Classes.
    it("shows only two quick replies, Schedule and Pricing, with no Classes", async () => {
      await renderChatWindow();
      // Every button in the window except Close and Send is a quick reply.
      const close = screen.getByRole("button", { name: "TEST CLOSE" });
      const send = screen.getByRole("button", { name: "TEST SEND" });
      const chips = screen
        .getAllByRole("button")
        .filter((button) => button !== close && button !== send);
      expect(chips.map((chip) => chip.textContent)).toEqual(chipLabels);
      expect(
        screen.queryByRole("button", { name: "TEST CHIP CLASSES" }),
      ).toBeNull();
    });

    it("shows the quick replies under the greeting, as outlined Buttons with their dictionary labels", async () => {
      await renderChatWindow();
      const greeting = screen.getByText("TEST GREETING");
      for (const label of chipLabels) {
        const chip = screen.getByRole("button", { name: label });
        expect(chip.getAttribute("type")).toBe("button"); // not a form submit
        // Button's secondary variant: the pill with a black outline, so they
        // read as suggestions next to the filled Send button.
        for (const name of ["rounded-full", "border-2", "tracking-button"]) {
          expect(chip.classList.contains(name), `${label}: ${name}`).toBe(true);
        }
        expect(comesAfter(greeting, chip), `${label} under greeting`).toBe(
          true,
        );
      }
    });

    // The answer comes from the answer engine, like a typed question, so it
    // stays up to date with Sanity (not a fixed answer in the dictionary).
    it.each(["a click", "Enter from the keyboard"])(
      "sends a quick reply's label to POST /api/chat with %s, then shows the answer",
      async (how) => {
        fetchMock.mockResolvedValue(answerResponse("TEST ANSWER"));
        await renderChatWindow("es");
        const user = userEvent.setup();
        const chip = screen.getByRole("button", { name: "TEST CHIP PRICING" });

        if (how === "a click") {
          await user.click(chip);
        } else {
          chip.focus();
          await user.keyboard("{Enter}");
        }

        await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
        const [url, options] = fetchMock.mock.calls[0];
        expect(url).toBe("/api/chat");
        expect(options.method).toBe("POST");
        expect(sentBody(fetchMock)).toEqual({
          question: "TEST CHIP PRICING",
          pageLanguage: "es",
          conversationId: expect.stringMatching(UUID),
        });
        // Shown as the visitor's question, then the answer.
        const asked = screen
          .getAllByText("TEST CHIP PRICING")
          .find((element) => element.tagName === "P");
        expect(asked?.classList.contains("bg-brand-black")).toBe(true);
        await screen.findByText("TEST ANSWER");
      },
    );
  });

  // FLU-93 (docs/DECISIONS.md, 2026-12-14, "A short privacy line in the chat
  // window"): one small, quiet line under the text box saying questions are
  // saved for 90 days, linking to the Privacy page. It stacks under the AI
  // notice (both don't fit on one line in the 360px window).
  describe("privacy line (FLU-93)", () => {
    function privacyLink() {
      return screen.getByRole("link", { name: "TEST PRIVACY LINK" });
    }
    // The whole line: the saved text, a dot, and the link.
    function privacyLine() {
      return privacyLink().closest("p")!;
    }

    it("shows the saved text and the Privacy link from the dictionary, under the text box and the AI notice", async () => {
      await renderChatWindow();
      const line = privacyLine();
      expect(line.textContent).toBe("TEST SAVED · TEST PRIVACY LINK");

      expect(screen.getByRole("dialog").contains(line)).toBe(true);
      const send = screen.getByRole("button", { name: "TEST SEND" });
      expect(
        send.compareDocumentPosition(line) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
      // Its own line under the AI notice, not inside it: the AI notice is the
      // dialog's description, and stays just that.
      const notice = screen.getByText("TEST AI NOTICE");
      expect(notice.contains(line)).toBe(false);
      expect(
        notice.compareDocumentPosition(line) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
      screen.getByRole("dialog", { description: "TEST AI NOTICE" });
    });

    it.each(["en", "es"] as const)(
      "links to the %s Privacy page, underlined so it reads as a link",
      async (locale) => {
        await renderChatWindow(locale);
        expect(privacyLink().getAttribute("href")).toBe(`/${locale}/privacy`);
        expect(privacyLink().classList.contains("underline")).toBe(true);
      },
    );

    it("is reached with Tab right after Send", async () => {
      await renderChatWindow();
      screen.getByRole("button", { name: "TEST SEND" }).focus();
      await userEvent.setup().tab();
      expect(document.activeElement).toBe(privacyLink());
    });

    it("on phones, is the last stop before Tab wraps back to the top of the window", async () => {
      stubScreen("phone");
      await renderChatWindow();
      privacyLink().focus();
      await userEvent.setup().tab();
      expect(document.activeElement).toBe(
        screen.getByRole("button", { name: "TEST CLOSE" }),
      );
    });

    // The launcher stays on screen between pages, so an open chat would
    // stay open over the Privacy page (and cover it on phones). Following the
    // link closes the chat, in the same tab.
    it("closes the chat when the Privacy link is followed, in the same tab", async () => {
      // jsdom can't change pages: stop the link once the chat has had its turn.
      const stopNavigation = (event: MouseEvent) => event.preventDefault();
      window.addEventListener("click", stopNavigation);
      try {
        const { onClose } = await renderChatWindow();
        expect(privacyLink().getAttribute("target")).toBeNull();

        await userEvent.setup().click(privacyLink());

        expect(onClose).toHaveBeenCalledTimes(1);
      } finally {
        window.removeEventListener("click", stopNavigation);
      }
    });

    // Small and quiet, with brand classes only.
    // 14px on phones (FLU-123: 12px Cormorant was hard to read on a phone),
    // still 12px on desktop.
    it("is small, centred and quiet: text-label on phones, text-xs on desktop, text-brand-black/60", async () => {
      await renderChatWindow();
      const line = privacyLine();
      for (const name of [
        "text-label",
        "md:text-xs",
        "text-center",
        "text-brand-black/60",
      ]) {
        expect(line.classList.contains(name), `missing class ${name}`).toBe(
          true,
        );
      }
      for (const element of [line, privacyLink()]) {
        expect(element.getAttribute("style")).toBeNull(); // no inline styles
        expect(element.className).not.toMatch(/#[0-9a-f]{3,8}/i); // no raw hex
      }
    });
  });

  // FLU-115: Fluxbot writes [schedule], [plans] or [whatsapp] instead of a web
  // address, and the window shows a labelled link from the dictionary.
  describe("links in answers (FLU-115)", () => {
    it("turns the link codes into labelled links that open in a new tab", async () => {
      fetchMock.mockResolvedValue(
        answerResponse(
          "Times on our [schedule], prices on our [plans], or message us on [whatsapp].",
        ),
      );
      await renderChatWindow();

      await ask("TEST QUESTION");

      const links = [
        ["TEST LINK SCHEDULE", fitcoScheduleUrl],
        ["TEST LINK PLANS", fitcoPackagesUrl],
        ["TEST LINK WHATSAPP", "https://wa.me/521112223333"],
      ];
      for (const [label, href] of links) {
        const link = await screen.findByRole("link", { name: label });
        expect(link.getAttribute("href")).toBe(href);
        expect(link.getAttribute("target")).toBe("_blank");
        expect(link.getAttribute("rel")).toBe("noopener noreferrer");
      }
      // The codes themselves never show.
      expect(
        screen.queryByText(/\[schedule\]|\[plans\]|\[whatsapp\]/),
      ).toBeNull();
    });

    it("keeps the text around a link in the same message", async () => {
      fetchMock.mockResolvedValue(answerResponse("Book on our [schedule]!"));
      await renderChatWindow();

      await ask("TEST QUESTION");

      const link = await screen.findByRole("link", {
        name: "TEST LINK SCHEDULE",
      });
      expect(link.parentElement?.textContent).toBe(
        "Book on our TEST LINK SCHEDULE!",
      );
    });

    it("shows WhatsApp as plain text when there's no WhatsApp link", async () => {
      fetchMock.mockResolvedValue(answerResponse("Message us on [whatsapp]."));
      await renderChatWindow("en", null);

      await ask("TEST QUESTION");

      await screen.findByText("Message us on TEST LINK WHATSAPP.");
      expect(
        screen.queryByRole("link", { name: "TEST LINK WHATSAPP" }),
      ).toBeNull();
    });

    it("leaves codes in the visitor's own question as plain text", async () => {
      fetchMock.mockResolvedValue(answerResponse("TEST ANSWER"));
      await renderChatWindow();

      // "[[" types a real "[" (user-event reads "[name]" as a key).
      await ask("what is [[plans]?");

      await screen.findByText("TEST ANSWER");
      screen.getByText("what is [plans]?");
      expect(
        screen.queryByRole("link", { name: "TEST LINK PLANS" }),
      ).toBeNull();
    });

    it("wraps long words so they stay inside the bubble", async () => {
      fetchMock.mockResolvedValue(answerResponse("TEST ANSWER"));
      await renderChatWindow();

      await ask("TEST QUESTION");

      const answer = await screen.findByText("TEST ANSWER");
      expect(answer.className).toContain("wrap-break-word");
      expect(screen.getByText("TEST QUESTION").className).toContain(
        "wrap-break-word",
      );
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

    // Track B's reply format isn't final. Anything but a string answer would
    // otherwise go straight into the page and could crash it.
    it("shows the error message when a 200 reply has no answer", async () => {
      fetchMock.mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({}),
      });
      await renderChatWindow();

      await ask("When is spin?");

      await screen.findByText("TEST ERROR");
    });

    it("shows the error message when the answer isn't text", async () => {
      fetchMock.mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({ answer: { text: "Spin is at 7am." } }),
      });
      await renderChatWindow();

      await ask("When is spin?");

      await screen.findByText("TEST ERROR");
    });

    it("shows the error message when the reply is null", async () => {
      fetchMock.mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => null,
      });
      await renderChatWindow();

      await ask("When is spin?");

      await screen.findByText("TEST ERROR");
    });

    it("shows the limit message when the per-visitor limit refuses (FLU-87)", async () => {
      fetchMock.mockResolvedValue(limitResponse);
      await renderChatWindow();

      await ask("When is spin?");

      await screen.findByText("TEST LIMIT");
      expect(screen.queryByText("TEST ERROR")).toBeNull();
    });
  });

  // On phones the window is a modal sheet over the dimmed page (FLU-123), so
  // the page behind it must be out of reach: no Tab, no screen reader, no
  // scrolling.
  describe("on phones (modal sheet)", () => {
    beforeEach(() => stubScreen("phone"));

    it("is a modal dialog", async () => {
      await renderChatWindowOverPage();
      expect(screen.getByRole("dialog").getAttribute("aria-modal")).toBe(
        "true",
      );
    });

    it("keeps Tab and Shift+Tab inside the window", async () => {
      const { pageControls } = await renderChatWindowOverPage();
      const user = userEvent.setup();
      const dialog = screen.getByRole("dialog");
      await user.type(screen.getByRole("textbox"), "When is spin?");

      for (const keys of ["{Tab}", "{Shift>}{Tab}{/Shift}"]) {
        for (let i = 0; i < 8; i++) {
          await user.keyboard(keys);
          expect(dialog.contains(document.activeElement)).toBe(true);
          expect(pageControls).not.toContain(document.activeElement);
        }
      }
    });

    // Focus starts on the window itself on phones (FLU-123). Shift+Tab from
    // there used to leave the chat for the browser's address bar.
    it("sends Shift+Tab straight after opening to the last control, not out of the window", async () => {
      const { pageControls } = await renderChatWindowOverPage();
      const user = userEvent.setup();
      const dialog = screen.getByRole("dialog");
      expect(document.activeElement).toBe(dialog);

      await user.keyboard("{Shift>}{Tab}{/Shift}");
      // The privacy link: the last control in the window.
      expect(document.activeElement).toBe(
        screen.getByRole("link", { name: "TEST PRIVACY LINK" }),
      );
      expect(pageControls).not.toContain(document.activeElement);
    });

    it("hides the page behind it from screen readers and the keyboard (inert)", async () => {
      const { page } = await renderChatWindowOverPage();
      expect(page.closest("[inert]")).not.toBeNull();
      expect(screen.getByRole("dialog").closest("[inert]")).toBeNull();
    });

    it("stops the page behind it from scrolling", async () => {
      await renderChatWindowOverPage();
      expect(
        document.documentElement.classList.contains("overflow-hidden"),
      ).toBe(true);
    });

    it("gives the page back when it closes", async () => {
      const { page, unmount } = await renderChatWindowOverPage();
      unmount();
      expect(page.closest("[inert]")).toBeNull();
      expect(
        document.documentElement.classList.contains("overflow-hidden"),
      ).toBe(false);
    });
  });

  // On desktop it's a small window beside the page: the page stays usable.
  describe("on desktop", () => {
    beforeEach(() => stubScreen("desktop"));

    it("isn't modal, and leaves the page behind it usable", async () => {
      const { page } = await renderChatWindowOverPage();
      expect(screen.getByRole("dialog").hasAttribute("aria-modal")).toBe(false);
      expect(page.closest("[inert]")).toBeNull();
      expect(
        document.documentElement.classList.contains("overflow-hidden"),
      ).toBe(false);
    });
  });

  // FLU-123 (Kanami's iPhone screenshots): on phones the window used to fill
  // the screen, and the iOS keyboard pushed its header off the top. Now it's
  // a floating sheet that fits the part of the screen the visitor can see.
  describe("on phones: a floating sheet that fits above the keyboard (FLU-123)", () => {
    beforeEach(() => stubScreen("phone"));

    function sheet() {
      return screen.getByRole("dialog");
    }

    it("floats as a rounded sheet over a dimmed page", async () => {
      await renderChatWindow();
      for (const name of [
        "rounded-2xl",
        "shadow-2xl",
        "border-brand-black/15",
        "overflow-hidden",
      ]) {
        expect(sheet().classList.contains(name), name).toBe(true);
      }
      const backdrop = document.querySelector("[data-chat-backdrop]");
      expect(backdrop, "backdrop").not.toBeNull();
      expect(backdrop!.getAttribute("aria-hidden")).toBe("true");
      for (const name of [
        "fixed",
        "inset-0",
        "bg-brand-black/40",
        "md:hidden",
      ]) {
        expect(backdrop!.classList.contains(name), name).toBe(true);
      }
      // Under the sheet, not over it.
      expect(
        backdrop!.compareDocumentPosition(sheet()) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    });

    it("without visualViewport, keeps its plain position: 56px from the top, 12px from the sides and bottom", async () => {
      await renderChatWindow();
      for (const name of ["inset-x-3", "top-14", "bottom-3"]) {
        expect(sheet().classList.contains(name), name).toBe(true);
      }
      expect(sheet().classList.contains("top-(--chat-top)")).toBe(false);
      expect(sheet().style.getPropertyValue("--chat-top")).toBe("");
    });

    it("fits inside the visible area: 56px below its top, 12px above its bottom", async () => {
      stubVisualViewport(800);
      await renderChatWindow();
      expect(sheet().style.getPropertyValue("--chat-top")).toBe("56px");
      expect(sheet().style.getPropertyValue("--chat-height")).toBe("732px"); // 800 - 56 - 12
      for (const name of [
        "top-(--chat-top)",
        "h-(--chat-height)",
        "inset-x-3",
      ]) {
        expect(sheet().classList.contains(name), name).toBe(true);
      }
      expect(sheet().classList.contains("top-14")).toBe(false);
    });

    // iOS: the keyboard shrinks the visible area and slides it down the page.
    it("follows the keyboard: stays inside the visible area, with 8px margins", async () => {
      const viewport = stubVisualViewport(800);
      await renderChatWindow();

      viewport.move({ height: 400, offsetTop: 300 });
      expect(sheet().style.getPropertyValue("--chat-top")).toBe("308px");
      expect(sheet().style.getPropertyValue("--chat-height")).toBe("384px"); // 400 - 8 - 8
      expect(sheet().classList.contains("inset-x-2")).toBe(true);

      // Keyboard closed again: back to the roomy margins.
      viewport.move({ height: 800, offsetTop: 0 });
      expect(sheet().style.getPropertyValue("--chat-top")).toBe("56px");
      expect(sheet().classList.contains("inset-x-3")).toBe(true);
    });

    it("slides smoothly, except with reduced motion, and never on desktop", async () => {
      await renderChatWindow();
      for (const name of [
        "transition-[top,height,left,right]",
        "motion-reduce:transition-none",
        "md:transition-none",
      ]) {
        expect(sheet().classList.contains(name), name).toBe(true);
      }
    });

    // The keyboard would cover the greeting and quick replies straight away.
    it("doesn't open the keyboard on opening: focus goes to the window, not the input", async () => {
      await renderChatWindow();
      expect(document.activeElement).toBe(sheet());
      expect(document.activeElement).not.toBe(screen.getByRole("textbox"));
      expect(sheet().getAttribute("tabindex")).toBe("-1");
    });

    it("uses small quick replies (44px), lighter next to the greeting", async () => {
      await renderChatWindow();
      const chip = screen.getByRole("button", { name: "TEST CHIP SCHEDULE" });
      expect(chip.classList.contains("min-h-11")).toBe(true);
    });
  });

  describe("on desktop, unchanged by FLU-123", () => {
    beforeEach(() => stubScreen("desktop"));

    it("puts the cursor in the input on opening, with a mouse", async () => {
      await renderChatWindow();
      expect(document.activeElement).toBe(screen.getByRole("textbox"));
    });

    it("has no dimmed page and keeps the normal quick replies (48px)", async () => {
      stubVisualViewport(800);
      await renderChatWindow();
      expect(document.querySelector("[data-chat-backdrop]")).toBeNull();
      const chip = screen.getByRole("button", { name: "TEST CHIP SCHEDULE" });
      expect(chip.classList.contains("min-h-12")).toBe(true);
      // visualViewport is only for phones.
      expect(
        screen.getByRole("dialog").style.getPropertyValue("--chat-top"),
      ).toBe("");
    });

    // A tablet wider than 768px still has an on-screen keyboard.
    it("doesn't open the keyboard on a touch screen either", async () => {
      stubScreen("desktop", { touch: true });
      await renderChatWindow();
      expect(document.activeElement).toBe(screen.getByRole("dialog"));
    });
  });

  describe("scrolling to the newest message (FLU-123)", () => {
    // jsdom has no layout: give the list a height and watch scrollTop.
    function watchScroll() {
      const list = screen.getByRole("dialog").querySelector("[aria-live]")!;
      const scrolledTo: number[] = [];
      Object.defineProperty(list, "scrollHeight", {
        configurable: true,
        get: () => 1234,
      });
      Object.defineProperty(list, "scrollTop", {
        configurable: true,
        get: () => 0,
        set: (value: number) => scrolledTo.push(value),
      });
      return { list, scrolledTo };
    }

    it("scrolls to the end for the question, 'Thinking…' and the answer", async () => {
      let sendAnswer!: (response: unknown) => void;
      fetchMock.mockReturnValue(
        new Promise((resolve) => {
          sendAnswer = resolve;
        }),
      );
      await renderChatWindow();
      const { scrolledTo } = watchScroll();

      await ask("TEST QUESTION");
      await screen.findByText("TEST THINKING");
      const beforeAnswer = scrolledTo.length;
      expect(beforeAnswer).toBeGreaterThan(0);
      expect(new Set(scrolledTo)).toEqual(new Set([1234]));

      sendAnswer(answerResponse("TEST ANSWER"));
      await screen.findByText("TEST ANSWER");
      expect(scrolledTo.length).toBeGreaterThan(beforeAnswer);
      expect(scrolledTo.at(-1)).toBe(1234);
    });

    it("scrolls to the end when the keyboard changes the space", async () => {
      stubScreen("phone");
      const viewport = stubVisualViewport(800);
      await renderChatWindow();
      const { scrolledTo } = watchScroll();

      viewport.move({ height: 400, offsetTop: 300 });
      expect(scrolledTo.at(-1)).toBe(1234);
    });

    // The sheet's height slides for 200ms, so the list keeps changing size
    // after the keyboard event: it stays at the end while it does.
    it("stays at the end while the list changes size", async () => {
      let onResize: (() => void) | undefined;
      vi.stubGlobal(
        "ResizeObserver",
        class {
          constructor(callback: () => void) {
            onResize = callback;
          }
          observe() {}
          disconnect() {}
        },
      );
      await renderChatWindow();
      const { scrolledTo } = watchScroll();

      onResize!();
      expect(scrolledTo).toEqual([1234]);
    });

    it("doesn't scroll the page behind when the list hits its end", async () => {
      await renderChatWindow();
      const list = screen.getByRole("dialog").querySelector("[aria-live]")!;
      expect(list.classList.contains("overscroll-contain")).toBe(true);
    });
  });

  describe("chat text and notices (FLU-123)", () => {
    it("uses 17px chat text on phones and the body size on desktop", async () => {
      await renderChatWindow();
      const list = screen.getByRole("dialog").querySelector("[aria-live]")!;
      for (const name of ["text-[17px]/snug", "md:text-body-lg"]) {
        expect(list.classList.contains(name), name).toBe(true);
      }
    });

    it("keeps line breaks in answers and questions", async () => {
      fetchMock.mockResolvedValue(answerResponse("TEST LINE 1\nTEST LINE 2"));
      await renderChatWindow();
      await ask("TEST QUESTION");

      const answer = await screen.findByText(/TEST LINE 1/);
      expect(answer.textContent).toBe("TEST LINE 1\nTEST LINE 2");
      expect(answer.classList.contains("whitespace-pre-line")).toBe(true);
      expect(
        screen
          .getByText("TEST QUESTION")
          .classList.contains("whitespace-pre-line"),
      ).toBe(true);
    });

    it("shows 'Thinking…' as a pale bubble", async () => {
      fetchMock.mockReturnValue(new Promise(() => {}));
      await renderChatWindow();
      await ask("TEST QUESTION");

      const thinking = await screen.findByText("TEST THINKING");
      expect(thinking.getAttribute("data-chat-notice")).toBe("thinking");
      for (const name of ["rounded-2xl", "bg-brand-sand/50", "italic"]) {
        expect(thinking.classList.contains(name), name).toBe(true);
      }
    });

    it.each([
      ["error", serverErrorResponse, "TEST ERROR"],
      ["limit", limitResponse, "TEST LIMIT"],
    ] as const)(
      "shows the %s message as an outlined bubble",
      async (kind, response, message) => {
        fetchMock.mockResolvedValue(response);
        await renderChatWindow();
        await ask("TEST QUESTION");

        const notice = await screen.findByText(message);
        expect(notice.getAttribute("data-chat-notice")).toBe(kind);
        for (const name of ["rounded-2xl", "border", "border-brand-sand"]) {
          expect(notice.classList.contains(name), name).toBe(true);
        }
      },
    );

    it("balances the AI notice's lines when it wraps", async () => {
      await renderChatWindow();
      const notice = screen.getByText("TEST AI NOTICE");
      expect(notice.classList.contains("text-balance")).toBe(true);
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
