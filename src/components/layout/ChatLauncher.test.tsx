// Unit tests for ChatLauncher (FLU-84, Track C: C1): the floating "Chat with
// Flux" button that lazy-loads the chat window, and opening and closing it
// with the mouse and the keyboard. Plus C2 (FLU-89): it only shows once a
// health check says the answer engine is up.
// The chat window's own behavior (sending, "thinking…", errors) is tested in
// ChatWindow.test.tsx.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ChatLauncher } from "./ChatLauncher";

// A fresh copy of ChatLauncher that counts how many times the chat window's
// code is loaded. vi.resetModules gives it new copies of its imports, and
// vi.doMock counts the first time anything imports ./ChatWindow from then on.
// So a static import in ChatLauncher would count as loaded before any click,
// whatever the other tests have opened before (they run in any order).
async function freshLauncherCountingChatWindowLoads() {
  vi.resetModules();
  const chatWindow = { loads: 0 };
  vi.doMock("./ChatWindow", async (importOriginal) => {
    chatWindow.loads += 1;
    return importOriginal();
  });
  const { ChatLauncher: FreshLauncher } = await import("./ChatLauncher");
  return { FreshLauncher, chatWindow };
}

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

// The launcher only appears once the health check says the engine is up
// (C2), so tests wait for it.
function findLauncher() {
  return screen.findByRole("button", { name: "TEST LAUNCHER" });
}

async function renderLauncher() {
  const view = render(<ChatLauncher text={text} locale="en" />);
  await findLauncher();
  return view;
}

// Fake replies from the health check. Track B hasn't decided the URL or the
// reply yet (FLU-82, FLU-87). Until then the launcher expects
// GET /api/health → 200 { ok: true }.
const healthyResponse = {
  ok: true,
  status: 200,
  json: async () => ({ ok: true }),
};
const unhealthyPayload = {
  ok: true,
  status: 200,
  json: async () => ({ ok: false }),
};
const serviceUnavailable = {
  ok: false,
  status: 503,
  json: async () => ({ ok: false }),
};
const notJson = {
  ok: true,
  status: 200,
  json: async () => {
    throw new SyntaxError("Unexpected token '<'");
  },
};

// The chat window is a dialog named by its header.
function findChatWindow() {
  return screen.findByRole("dialog", { name: "TEST TITLE" });
}

describe("ChatLauncher", () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    // The only request these tests answer is the health check: healthy unless
    // a test says otherwise. (The chat window's own requests are tested in
    // ChatWindow.test.tsx.)
    fetchMock = vi.fn().mockResolvedValue(healthyResponse);
    vi.stubGlobal("fetch", fetchMock);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("shows the launcher with its dictionary label, and no chat window yet", async () => {
    await renderLauncher();
    getLauncher();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  // Same color switching as "View schedule" (FloatingButton): white over dark
  // sections and photos, black over light ones.
  describe("color", () => {
    // Adds a fake dark section and says where it is on the screen. jsdom
    // doesn't do layout, so every real position would be 0.
    function addDarkSection(
      top: number,
      bottom: number,
      left = 0,
      right = 1280,
    ) {
      const section = document.createElement("div");
      section.setAttribute("data-dark", "");
      document.body.append(section);
      const spy = vi.spyOn(section, "getBoundingClientRect");
      const place = (t: number, b: number) =>
        spy.mockReturnValue({ top: t, bottom: b, left, right } as DOMRect);
      place(top, bottom);
      return place;
    }

    beforeEach(() => {
      // The launcher: a 56px circle, 30px above the bottom of an 800px screen
      // and 24px from the right of a 1280px screen (its middle is x = 1228,
      // y = 742).
      vi.spyOn(
        HTMLButtonElement.prototype,
        "getBoundingClientRect",
      ).mockReturnValue({
        top: 714,
        height: 56,
        left: 1200,
        width: 56,
      } as DOMRect);
    });
    afterEach(() => {
      vi.restoreAllMocks();
      document.querySelectorAll("[data-dark]").forEach((el) => el.remove());
    });

    it("is a white circle with a black icon over a dark section", async () => {
      addDarkSection(0, 800);
      await renderLauncher();
      expect(getLauncher().className).toContain("bg-brand-white/90");
      expect(getLauncher().className).toContain("text-brand-black");
    });

    it("is a black circle with a white icon when there's no dark section behind it", async () => {
      addDarkSection(-900, -100);
      await renderLauncher();
      expect(getLauncher().className).toContain("bg-brand-black");
      expect(getLauncher().className).toContain("text-brand-white");
    });

    it("is black when the dark section is beside it, not behind it", async () => {
      addDarkSection(0, 800, 0, 600); // ends at x = 600; the launcher's middle is 1228
      await renderLauncher();
      expect(getLauncher().className).toContain("bg-brand-black");
    });

    it("changes color when the page scrolls", async () => {
      const place = addDarkSection(0, 800);
      await renderLauncher();
      expect(getLauncher().className).toContain("bg-brand-white/90");

      place(-900, -100); // scrolled past the dark section
      act(() => {
        window.dispatchEvent(new Event("scroll"));
      });
      expect(getLauncher().className).toContain("bg-brand-black");
    });

    // The launcher is in the layout, so it stays on screen when the visitor
    // moves to another page (e.g. Policies → home with the logo). The page
    // changes under it without any scroll, so it has to notice that too.
    it("changes color when the page changes under it, without scrolling", async () => {
      await renderLauncher();
      expect(getLauncher().className).toContain("bg-brand-black");

      addDarkSection(0, 800); // the new page has a dark Hero behind the launcher

      await waitFor(() =>
        expect(getLauncher().className).toContain("bg-brand-white/90"),
      );
    });
  });

  // Matches the wireframe: a round icon-only button. Screen readers (and these
  // tests) still find it by its dictionary label, through aria-label.
  it("is a 56px circle with only a chat bubble icon, named by aria-label", async () => {
    await renderLauncher();
    const launcher = getLauncher();
    expect(launcher.getAttribute("aria-label")).toBe("TEST LAUNCHER");
    expect(launcher.textContent).toBe(""); // no visible text
    expect(launcher.classList.contains("size-14")).toBe(true);
    expect(launcher.classList.contains("rounded-full")).toBe(true);
    const icon = launcher.querySelector("svg");
    expect(icon?.getAttribute("aria-hidden")).toBe("true");
  });

  // "View schedule" is 64px tall, 26px from the bottom on desktop, so its
  // middle is 58px up. The 56px launcher's middle lines up at 30px + 28px = 58px.
  it("lines up with the middle of 'View schedule' on desktop, and sits above it on phones", async () => {
    await renderLauncher();
    const classes = getLauncher().parentElement!.classList;
    for (const name of [
      "fixed",
      "right-4",
      "bottom-20",
      "md:right-6",
      "md:bottom-7.5",
    ]) {
      expect(classes.contains(name), `missing class ${name}`).toBe(true);
    }
  });

  it("doesn't load the chat window's code until the launcher is clicked", async () => {
    const { FreshLauncher, chatWindow } =
      await freshLauncherCountingChatWindowLoads();

    render(<FreshLauncher text={text} locale="en" />);
    await findLauncher();
    expect(chatWindow.loads).toBe(0);

    await userEvent.setup().click(getLauncher());
    await findChatWindow();
    expect(chatWindow.loads).toBe(1);
  });

  it("opens the chat window when the launcher is clicked", async () => {
    await renderLauncher();
    await userEvent.setup().click(getLauncher());
    await findChatWindow();
  });

  it("reaches the launcher with Tab and opens the chat window with Enter", async () => {
    const user = userEvent.setup();
    await renderLauncher();

    await user.tab();
    expect(document.activeElement).toBe(getLauncher());

    await user.keyboard("{Enter}");
    await findChatWindow();
  });

  it("moves focus into the question input when it opens", async () => {
    await renderLauncher();
    await userEvent.setup().click(getLauncher());

    const input = await screen.findByRole("textbox");
    await waitFor(() => expect(document.activeElement).toBe(input));
  });

  it("reaches every control in the chat window with Tab", async () => {
    const user = userEvent.setup();
    await renderLauncher();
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
    await renderLauncher();
    await user.click(getLauncher());
    await findChatWindow();

    await user.keyboard("{Escape}");

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(document.activeElement).toBe(getLauncher());
  });

  it("closes with the close (×) button and returns focus to the launcher", async () => {
    const user = userEvent.setup();
    await renderLauncher();
    await user.click(getLauncher());
    await findChatWindow();

    await user.click(screen.getByRole("button", { name: "TEST CLOSE" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(document.activeElement).toBe(getLauncher());
  });

  // On phones the open chat makes the page behind it inert, launcher included.
  // Browsers can't focus an inert element, so focus must only go back to the
  // launcher once the page is usable again. (jsdom focuses it anyway, so this
  // test checks the launcher isn't inert at the moment it gets focus.)
  it("on phones, gives focus back only once the launcher is usable again", async () => {
    vi.stubGlobal("matchMedia", (query: string) => ({
      matches: false, // narrower than 48rem: a phone
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }));
    const user = userEvent.setup();
    await renderLauncher();
    await user.click(getLauncher());
    await findChatWindow();
    expect(getLauncher().closest("[inert]")).not.toBeNull();

    const inertWhenFocused: boolean[] = [];
    getLauncher().addEventListener("focus", (event) => {
      inertWhenFocused.push(
        (event.target as HTMLElement).closest("[inert]") !== null,
      );
    });
    await user.keyboard("{Escape}");

    await waitFor(() => expect(document.activeElement).toBe(getLauncher()));
    expect(inertWhenFocused).toEqual([false]);
  });

  // C2 (FLU-89): no chat button that doesn't work. The launcher asks the
  // answer engine if it's up, and only shows when it is. Down, slow or broken:
  // nothing at all (no error, no empty button).
  describe("health check (C2, FLU-89)", () => {
    // Waits until the health check has been asked and its answer has reached
    // React, so "nothing shows" means the check said no, not "not yet".
    async function waitForTheCheck() {
      await waitFor(() => expect(fetchMock).toHaveBeenCalled());
      await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
    }

    afterEach(() => {
      vi.useRealTimers();
      vi.restoreAllMocks();
    });

    it("asks GET /api/health once, with a signal so it can be timed out", async () => {
      await renderLauncher();
      expect(fetchMock).toHaveBeenCalledTimes(1);
      const [url, options] = fetchMock.mock.calls[0];
      expect(url).toBe("/api/health");
      expect(options.signal).toBeInstanceOf(AbortSignal);
    });

    it("shows nothing until the health check answers, then the launcher", async () => {
      let answer!: (response: unknown) => void;
      fetchMock.mockReturnValue(
        new Promise((resolve) => {
          answer = resolve;
        }),
      );
      const { container } = render(<ChatLauncher text={text} locale="en" />);
      expect(container.innerHTML).toBe("");

      answer(healthyResponse);

      await findLauncher();
    });

    it.each([
      ["answers 503", () => fetchMock.mockResolvedValue(serviceUnavailable)],
      [
        "says the engine isn't ok",
        () => fetchMock.mockResolvedValue(unhealthyPayload),
      ],
      [
        "sends something that isn't JSON",
        () => fetchMock.mockResolvedValue(notJson),
      ],
      [
        "fails with a network error",
        () => fetchMock.mockRejectedValue(new TypeError("Failed to fetch")),
      ],
    ])(
      "shows nothing, and no error, when the health check %s",
      async (_, setUp) => {
        setUp();
        const consoleError = vi.spyOn(console, "error");
        const { container } = render(<ChatLauncher text={text} locale="en" />);

        await waitForTheCheck();

        expect(container.innerHTML).toBe(""); // no launcher, no empty wrapper
        expect(screen.queryByRole("button")).toBeNull();
        expect(consoleError).not.toHaveBeenCalled();
      },
    );

    it("gives up and shows nothing when the health check takes too long", async () => {
      vi.useFakeTimers();
      // Like a real fetch that never answers: it only stops when its signal
      // is aborted.
      fetchMock.mockImplementation(
        (_url: string, options: RequestInit) =>
          new Promise((_resolve, reject) => {
            options.signal?.addEventListener("abort", () =>
              reject(
                new DOMException("The operation was aborted.", "AbortError"),
              ),
            );
          }),
      );
      const { container } = render(<ChatLauncher text={text} locale="en" />);

      await act(() => vi.advanceTimersByTimeAsync(10_000));

      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(fetchMock.mock.calls[0][1].signal.aborted).toBe(true);
      expect(container.innerHTML).toBe("");
    });

    it("stops the health check if the launcher goes away before it answers", async () => {
      fetchMock.mockReturnValue(new Promise(() => {})); // never answers
      const { unmount } = render(<ChatLauncher text={text} locale="en" />);
      await waitFor(() => expect(fetchMock).toHaveBeenCalled());

      unmount();

      expect(fetchMock.mock.calls[0][1].signal.aborted).toBe(true);
    });

    it("checks only once, not again when the page re-renders it", async () => {
      const { rerender } = await renderLauncher();
      rerender(<ChatLauncher text={text} locale="es" />);
      await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    // The check can be swapped (e.g. for Track B's final one) without
    // touching the launcher.
    it("uses the check it's given instead of /api/health: says up → shows", async () => {
      const checkHealth = vi.fn(async () => true);
      render(
        <ChatLauncher text={text} locale="en" checkHealth={checkHealth} />,
      );
      await findLauncher();
      expect(checkHealth).toHaveBeenCalledTimes(1);
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it("uses the check it's given instead of /api/health: says down → nothing", async () => {
      const checkHealth = vi.fn(async () => false);
      const { container } = render(
        <ChatLauncher text={text} locale="en" checkHealth={checkHealth} />,
      );
      await waitFor(() => expect(checkHealth).toHaveBeenCalledTimes(1));
      await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
      expect(container.innerHTML).toBe("");
      expect(fetchMock).not.toHaveBeenCalled();
    });

    // A given check might throw straight away instead of returning a Promise
    // that rejects. That must count as "down" too, not crash the page.
    it.each([
      [
        "throws before returning a Promise",
        () => {
          throw new Error("boom");
        },
      ],
      [
        "returns a Promise that rejects",
        async () => Promise.reject(new Error("boom")),
      ],
    ])(
      "stays hidden, with no error escaping, when the check it's given %s",
      async (_, throwingCheck) => {
        const checkHealth = vi.fn(throwingCheck);
        // Errors React can't handle end up on the window (reportError) or in
        // console.error; record both.
        const escaped: unknown[] = [];
        const onError = (event: ErrorEvent) => {
          escaped.push(event.error);
          event.preventDefault(); // keep jsdom from printing it as well
        };
        window.addEventListener("error", onError);
        const consoleError = vi
          .spyOn(console, "error")
          .mockImplementation(() => {});

        try {
          let view: ReturnType<typeof render> | undefined;
          expect(() => {
            view = render(
              <ChatLauncher
                text={text}
                locale="en"
                checkHealth={checkHealth}
              />,
            );
          }).not.toThrow();
          await act(() => new Promise((resolve) => setTimeout(resolve, 0)));

          expect(checkHealth).toHaveBeenCalledTimes(1);
          expect(escaped).toEqual([]);
          expect(consoleError).not.toHaveBeenCalled();
          expect(view?.container.innerHTML).toBe("");
          expect(fetchMock).not.toHaveBeenCalled();
        } finally {
          window.removeEventListener("error", onError);
        }
      },
    );

    it("checks health without loading the chat window's code; it still loads only on click", async () => {
      const { FreshLauncher, chatWindow } =
        await freshLauncherCountingChatWindowLoads();

      render(<FreshLauncher text={text} locale="en" />);
      await findLauncher();
      expect(fetchMock).toHaveBeenCalledWith("/api/health", expect.anything());
      expect(chatWindow.loads).toBe(0);

      await userEvent.setup().click(getLauncher());
      await findChatWindow();
      expect(chatWindow.loads).toBe(1);
    });
  });
});
