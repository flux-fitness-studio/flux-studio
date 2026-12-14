// Unit tests for ChatLauncher (FLU-84, Track C: C1): the floating "Chat with
// Flux" button that lazy-loads the chat window, and opening and closing it
// with the mouse and the keyboard.
// The chat window's own behavior (sending, "thinking…", errors) is tested in
// ChatWindow.test.tsx.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, screen, waitFor } from "@testing-library/react";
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

    it("is a white circle with a black icon over a dark section", () => {
      addDarkSection(0, 800);
      render(<ChatLauncher text={text} locale="en" />);
      expect(getLauncher().className).toContain("bg-brand-white/90");
      expect(getLauncher().className).toContain("text-brand-black");
    });

    it("is a black circle with a white icon when there's no dark section behind it", () => {
      addDarkSection(-900, -100);
      render(<ChatLauncher text={text} locale="en" />);
      expect(getLauncher().className).toContain("bg-brand-black");
      expect(getLauncher().className).toContain("text-brand-white");
    });

    it("is black when the dark section is beside it, not behind it", () => {
      addDarkSection(0, 800, 0, 600); // ends at x = 600; the launcher's middle is 1228
      render(<ChatLauncher text={text} locale="en" />);
      expect(getLauncher().className).toContain("bg-brand-black");
    });

    it("changes color when the page scrolls", () => {
      const place = addDarkSection(0, 800);
      render(<ChatLauncher text={text} locale="en" />);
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
      render(<ChatLauncher text={text} locale="en" />);
      expect(getLauncher().className).toContain("bg-brand-black");

      addDarkSection(0, 800); // the new page has a dark Hero behind the launcher

      await waitFor(() =>
        expect(getLauncher().className).toContain("bg-brand-white/90"),
      );
    });
  });

  // Matches the wireframe: a round icon-only button. Screen readers (and these
  // tests) still find it by its dictionary label, through aria-label.
  it("is a 56px circle with only a chat bubble icon, named by aria-label", () => {
    render(<ChatLauncher text={text} locale="en" />);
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
  it("lines up with the middle of 'View schedule' on desktop, and sits above it on phones", () => {
    render(<ChatLauncher text={text} locale="en" />);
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
    render(<ChatLauncher text={text} locale="en" />);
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
});
