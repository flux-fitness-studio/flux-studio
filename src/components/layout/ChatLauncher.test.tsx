// Unit tests for ChatLauncher (FLU-84, Track C: C1): the floating "Chat with
// Flux" button that lazy-loads the chat window, and opening and closing it
// with the mouse and the keyboard. Plus C2 (FLU-89): it only shows once a
// health check says the answer engine is up. Plus C3 (FLU-90): a pill over the
// top half of the Hero that shrinks into the circle where the Header turns
// white, and where it sits on the screen (bottom right corner on phones since
// "View schedule" was removed, FLU-107 and FLU-108). Plus FLU-125: the
// looping peek on touch screens (the hook itself: useLauncherPeek.test.ts).
// The chat window's own behavior (sending, "thinking…", errors) is tested in
// ChatWindow.test.tsx.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ChatLauncher } from "./ChatLauncher";
import { INITIAL_DELAY, PEEK_DURATION, PEEK_REST } from "./useLauncherPeek";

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

// The label next to the icon stays on the page in both shapes, so it can
// shrink smoothly instead of vanishing in one frame. Folded away (the circle):
// no width, see-through, and hidden from screen readers (the aria-label names
// the button). Shown (the pill): full width, solid, read out.
function label(launcher: HTMLElement) {
  return launcher.querySelector("span")!;
}
function expectLabelFolded(launcher: HTMLElement) {
  const classes = label(launcher).classList;
  for (const name of ["max-w-0", "opacity-0", "ml-0"]) {
    expect(classes.contains(name), `folded label: ${name}`).toBe(true);
  }
  expect(label(launcher).getAttribute("aria-hidden")).toBe("true");
}
function expectLabelShown(launcher: HTMLElement) {
  const classes = [...label(launcher).classList];
  expect(classes).toContain("opacity-100");
  expect(classes).toContain("ml-2");
  // A real width to grow into (max-width can be animated; width: auto can't):
  // 224px, room for the longest label, "Chatea con Fluxbot" (209px, FLU-108).
  expect(classes).toContain("max-w-56");
  expect(label(launcher).hasAttribute("aria-hidden")).toBe(false);
  // The dictionary label is inside it (with the hover text next to it, since
  // the robot hover, see "hover: the robot icon").
  within(label(launcher)).getByText("TEST LAUNCHER");
}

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

  // Color switching (useOverDark.ts): white over dark sections and photos,
  // black over light ones.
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

    // The middle of the launcher (y = 742) decides, not its edges: it sits
    // from 714 to 770, so both of these dark sections end behind it.
    it("is black when the dark section ends just above its middle", async () => {
      addDarkSection(0, 737);
      await renderLauncher();
      expect(getLauncher().className).toContain("bg-brand-black");
    });

    it("is white when the dark section ends just below its middle", async () => {
      addDarkSection(0, 747);
      await renderLauncher();
      expect(getLauncher().className).toContain("bg-brand-white/90");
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
    expectLabelFolded(launcher); // no visible text
    // At least 56 × 56 around one icon: the 56px circle.
    expect(launcher.classList.contains("min-w-14")).toBe(true);
    expect(launcher.classList.contains("min-h-14")).toBe(true);
    expect(launcher.classList.contains("rounded-full")).toBe(true);
    const icon = launcher.querySelector("svg");
    expect(icon?.getAttribute("aria-hidden")).toBe("true");
  });

  // C3 (FLU-90), reworked in FLU-108 (item 1): a pill ("Chat with Fluxbot")
  // over the Hero and the video, a 56px circle everywhere else. It shrinks at
  // "We Are Flux" (About), at the same moment it turns black, and stays a
  // circle further down, even over dark sections. The Hero and the video mark
  // themselves with data-chat-pill; the Header's own switch (useOverHero.ts,
  // halfway down the Hero) doesn't change.
  describe("shape and placement (C3, FLU-90; FLU-108)", () => {
    // The launcher's position: its middle is at x = 1228, y = 742 (a 1280 ×
    // 800 screen), like the color tests above. jsdom doesn't do layout, so
    // every real position would be 0.
    beforeEach(() => {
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

    // The home page's sections, as the launcher sees them:
    // - hero: dark, the Header's Hero, and the pill shows over it
    // - video: dark, and the pill shows over it
    // - about: "We Are Flux", light, with no marks
    // - darkPhoto: dark but further down (like the Classes photo), no pill
    const marks = {
      hero: ["data-hero", "data-dark", "data-chat-pill"],
      video: ["data-dark", "data-chat-pill"],
      about: [],
      darkPhoto: ["data-dark"],
    } as const;

    // Adds a fake section and says where it is on the screen (top and bottom,
    // full width). Returns a function to move it, as if the page scrolled.
    function addSection(kind: keyof typeof marks, top: number, bottom: number) {
      const section = document.createElement("section");
      section.setAttribute("data-test-section", kind);
      for (const mark of marks[kind]) section.setAttribute(mark, "");
      document.body.append(section);
      const spy = vi.spyOn(section, "getBoundingClientRect");
      const place = (t: number, b: number) =>
        spy.mockReturnValue({
          top: t,
          bottom: b,
          height: b - t,
          left: 0,
          right: 1280,
        } as DOMRect);
      place(top, bottom);
      return place;
    }

    // The top of the home page: the Hero (900px), the video (670px) right
    // under it, then "We Are Flux". scrollY: how far the page has scrolled.
    function addHomePage(scrollY: number) {
      const at = (top: number, bottom: number) =>
        [top - scrollY, bottom - scrollY] as const;
      const hero = addSection("hero", ...at(0, 900));
      const video = addSection("video", ...at(900, 1570));
      const about = addSection("about", ...at(1570, 3000));
      return (newScrollY: number) => {
        const move = (t: number, b: number) =>
          [t - newScrollY, b - newScrollY] as const;
        hero(...move(0, 900));
        video(...move(900, 1570));
        about(...move(1570, 3000));
      };
    }

    // Pretends the visitor scrolled, so the launcher checks again.
    function scroll() {
      act(() => {
        window.dispatchEvent(new Event("scroll"));
      });
    }

    function expectPill(launcher: HTMLElement) {
      // Button size="normal": a 48px-tall pill with 24px side padding.
      expect(launcher.classList.contains("min-h-12")).toBe(true);
      expect(launcher.classList.contains("px-6")).toBe(true);
      expect(launcher.classList.contains("min-w-14")).toBe(false);
      expect(launcher.classList.contains("rounded-full")).toBe(true);
      // The chat bubble icon and the label from the dictionary.
      expect(launcher.querySelector("svg")?.getAttribute("aria-hidden")).toBe(
        "true",
      );
      expectLabelShown(launcher);
    }

    function expectCircle(launcher: HTMLElement) {
      // Button size="icon": the 56px circle, with only the icon showing.
      expect(launcher.classList.contains("min-w-14")).toBe(true);
      expect(launcher.classList.contains("min-h-14")).toBe(true);
      expect(launcher.classList.contains("min-h-12")).toBe(false);
      expect(launcher.classList.contains("rounded-full")).toBe(true);
      expect(launcher.querySelector("svg")).not.toBeNull();
      expectLabelFolded(launcher); // no visible text
      // Screen readers still read the label.
      expect(launcher.getAttribute("aria-label")).toBe("TEST LAUNCHER");
    }

    // White: Button's light tone. Black: its dark tone.
    function expectWhite(launcher: HTMLElement) {
      expect(launcher.classList.contains("bg-brand-white/90")).toBe(true);
    }
    function expectBlack(launcher: HTMLElement) {
      expect(launcher.classList.contains("bg-brand-black")).toBe(true);
    }

    afterEach(() => {
      vi.restoreAllMocks();
      document
        .querySelectorAll("[data-test-section]")
        .forEach((el) => el.remove());
    });

    it("is a white pill with the chat bubble icon and its dictionary label over the Hero", async () => {
      addHomePage(0);
      await renderLauncher();
      expectPill(getLauncher());
      expectWhite(getLauncher());
    });

    // Past half the Hero, the Header turns white, but the launcher doesn't
    // change: it's over the video now, and stays a white pill.
    it("stays a white pill over the video, past the point where the Header turns white", async () => {
      addHomePage(800); // the launcher's middle (742) is over the video
      await renderLauncher();
      expectPill(getLauncher());
      expectWhite(getLauncher());
    });

    // The video ends where "We Are Flux" starts. The launcher's middle
    // (y = 742) decides both its colour and its shape, so they change at
    // the same scroll point.
    it("turns into a black circle at 'We Are Flux', at the same moment it turns black", async () => {
      const scrollTo = addHomePage(1570 - 747); // the video ends 5px below the middle
      await renderLauncher();
      expectPill(getLauncher());
      expectWhite(getLauncher());

      scrollTo(1570 - 737); // the video ends 5px above the middle
      scroll();
      expectCircle(getLauncher());
      expectBlack(getLauncher());
    });

    it("stays a circle over a dark section further down, even though it turns white there", async () => {
      addHomePage(2400); // the Hero and the video are far above
      addSection("darkPhoto", 0, 800); // like the Classes photo
      await renderLauncher();
      expectCircle(getLauncher());
      expectWhite(getLauncher());
    });

    it("opens back into the white pill when scrolling back up to the video", async () => {
      const scrollTo = addHomePage(1200); // over "We Are Flux"
      await renderLauncher();
      expectCircle(getLauncher());
      expectBlack(getLauncher());

      scrollTo(600); // back up: the video is behind the launcher again
      scroll();
      expectPill(getLauncher());
      expectWhite(getLauncher());
    });

    it("stays the circle while the chat is open, even over the Hero", async () => {
      const scrollTo = addHomePage(0);
      const user = userEvent.setup();
      await renderLauncher();
      expectPill(getLauncher());

      await user.click(getLauncher());
      await findChatWindow();
      expectCircle(getLauncher());

      scrollTo(100); // still over the Hero
      scroll();
      expectCircle(getLauncher());

      // Closed again over the Hero: the pill comes back.
      await user.keyboard("{Escape}");
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
      expectPill(getLauncher());
    });

    it("starts as the circle on a page without a Hero (like Policies or Privacy)", async () => {
      await renderLauncher();
      expect(document.querySelector("[data-hero]")).toBeNull();
      expectCircle(getLauncher());
    });

    it("is always a circle on a page without a Hero, even over a dark section", async () => {
      addSection("darkPhoto", 0, 800);
      await renderLauncher();
      expectCircle(getLauncher());
      expectWhite(getLauncher());
    });

    // The shrink is animated (Button's transition classes), and switched off
    // for visitors who asked their device for less motion.
    it("animates the shrink, except with reduced motion", async () => {
      addHomePage(0);
      await renderLauncher();
      const classes = getLauncher().classList;
      expect(classes.contains("transition-all")).toBe(true);
      expect(classes.contains("motion-reduce:transition-none")).toBe(true);
    });

    // A teammate's screen recording: 200ms with the width jumping in one frame
    // was too abrupt. The label folds away (width, fade, gap) over 700ms, and
    // the button follows it at the same pace. Reduced motion: no animation.
    // ease-out: it starts moving as soon as the scroll point is crossed, then
    // slows down as it settles into the circle.
    it("shrinks smoothly over 700ms, easing out: the label folds away instead of disappearing", async () => {
      const scrollTo = addHomePage(0);
      await renderLauncher();
      expectPill(getLauncher());
      const span = label(getLauncher());
      const smooth = [
        "overflow-hidden",
        "whitespace-nowrap",
        "transition-all",
        "duration-700",
        "ease-out",
        "motion-reduce:transition-none",
      ];
      for (const name of smooth) {
        expect(span.classList.contains(name), `pill label: ${name}`).toBe(true);
      }

      scrollTo(1200); // over "We Are Flux": the circle
      scroll();

      // The same label, still on the page, folding away (not removed).
      expect(label(getLauncher())).toBe(span);
      for (const name of smooth) {
        expect(span.classList.contains(name), `folded label: ${name}`).toBe(
          true,
        );
      }
      expectLabelFolded(getLauncher());

      // The button's own changes (padding, height, colour) take 700ms too:
      // the launcher's row sets it on the button (Button's own is 200ms).
      const row = getLauncher().parentElement!.classList;
      expect(row.contains("*:duration-700")).toBe(true);
      expect(row.contains("*:ease-out")).toBe(true);
    });

    // Phones (FLU-108): the floating "View schedule" button is gone
    // (FLU-107), so the launcher no longer sits 96px up to leave room for it.
    // It goes to the bottom right corner, 16px from the right and 16px from
    // the bottom, and stays there as a pill and as a circle.
    // Desktop doesn't change: 24px from the right, in a 56px-tall row 30px
    // from the bottom (md:bottom-7.5 + h-14: middle 58px up). Both shapes are
    // centred in that row (flex items-center), so the shrink never moves the
    // launcher's middle.
    it.each([
      ["pill", 0, expectPill],
      ["circle", 1200, expectCircle],
    ] as const)(
      "as a %s, sits in the bottom right corner on phones, and in the same place as before on desktop",
      async (_, scrollY, expectShape) => {
        addHomePage(scrollY);
        await renderLauncher();
        expectShape(getLauncher());

        const row = getLauncher().parentElement!.classList;
        for (const name of [
          "fixed",
          "z-20",
          "flex",
          "items-center",
          "h-14", // 56px row: the circle fills it, the pill is centred in it
          "right-4", // phones: 16px from the right
          "bottom-4", // phones: 16px from the bottom, in the corner
          "md:right-6", // desktop: 24px from the right
          "md:bottom-7.5", // desktop: middle 58px up, as before
        ]) {
          expect(row.contains(name), `missing class ${name}`).toBe(true);
        }
        // The old phone offsets, left for "View schedule".
        for (const old of ["bottom-24", "bottom-20"]) {
          expect(row.contains(old), `old phone offset ${old}`).toBe(false);
        }
      },
    );

    // FLU-108: it looks clickable. A <button> gets the plain arrow cursor by
    // default (Tailwind v4), so it asks for the pointer. On hover, the same
    // diagonal sweep in both colours (Button, BRAND.md): when white, a sand
    // to black layer, with a white icon and label and a white ring; when
    // black, a sand to white layer, with a black icon and a black ring.
    it.each([
      ["white", 0, "before:from-brand-sand"],
      ["white", 0, "before:to-brand-black"],
      ["white", 0, "hover:text-brand-white"],
      ["white", 0, "hover:ring-brand-white"],
      ["black", 1200, "before:from-brand-sand"],
      ["black", 1200, "before:to-brand-white"],
      ["black", 1200, "hover:text-brand-black"],
      ["black", 1200, "hover:ring-brand-black"],
    ] as const)(
      "when %s (scrolled %ipx), shows the pointer cursor and its hover: %s",
      async (_, scrollY, hover) => {
        addHomePage(scrollY);
        await renderLauncher();
        const classes = getLauncher().classList;
        expect(classes.contains("cursor-pointer"), "cursor-pointer").toBe(true);
        expect(classes.contains(hover), hover).toBe(true);
        // The colour change on hover fades too (Button's transition).
        expect(classes.contains("transition-all")).toBe(true);
      },
    );

    // On hover (a mouse only: phones can't hover), the chat bubble turns into
    // Fluxbot's robot icon, a TV-headed robot, and the pill says
    // launcherHover ("Ask me anything" / "Pregúntame algo") instead of its
    // label. The circle only swaps the icon. CSS does the swap (group-hover),
    // so these tests check the classes: jsdom has no hover.
    describe("hover: the robot icon and 'Ask me anything'", () => {
      function icon(launcher: HTMLElement, name: "chat" | "robot") {
        const svg = launcher.querySelector(`svg[data-icon="${name}"]`);
        expect(svg, `${name} icon`).not.toBeNull();
        return svg!;
      }

      // The button itself is the group, so only hovering the button counts
      // (not the 4px strips of its 56px row above and below the 48px pill).
      it("reacts to hovering the button itself", async () => {
        addHomePage(0);
        await renderLauncher();
        expect(getLauncher().classList.contains("group")).toBe(true);
      });

      it.each([
        ["pill", 0, expectPill],
        ["circle", 1200, expectCircle],
      ] as const)(
        "as a %s, swaps the chat bubble for the robot icon on hover",
        async (_, scrollY, expectShape) => {
          addHomePage(scrollY);
          await renderLauncher();
          const launcher = getLauncher();
          expectShape(launcher);

          // The chat bubble shows until hovered.
          const bubble = icon(launcher, "chat");
          expect(bubble.getAttribute("aria-hidden")).toBe("true");
          expect(bubble.classList.contains("group-hover:hidden")).toBe(true);
          expect(bubble.classList.contains("hidden")).toBe(false);

          // The robot shows only on hover, in the same place and size.
          const robot = icon(launcher, "robot");
          expect(robot.getAttribute("aria-hidden")).toBe("true");
          expect(robot.classList.contains("hidden")).toBe(true);
          expect(robot.classList.contains("group-hover:block")).toBe(true);
          expect(robot.classList.contains("shrink-0")).toBe(true);
          expect(robot.getAttribute("viewBox")).toBe("0 0 24 24");
          expect(robot.getAttribute("width")).toBe("24");
          expect(robot.getAttribute("height")).toBe("24");
          // Its head is a screen (a TV).
          expect(robot.querySelector("rect")).not.toBeNull();
        },
      );

      // Brand colours only (BRAND.md): it draws in the button's text colour
      // (currentColor), so it's black on the white button and white on the
      // black one, and turns black with the black button's hover sweep.
      it("draws the robot only in currentColor: no hex or other colours", async () => {
        addHomePage(0);
        await renderLauncher();
        const robot = icon(getLauncher(), "robot");
        for (const element of [robot, ...robot.querySelectorAll("*")]) {
          for (const attribute of ["fill", "stroke", "color", "stop-color"]) {
            const value = element.getAttribute(attribute);
            if (value === null) continue;
            expect(
              ["none", "currentColor"],
              `${element.tagName} ${attribute}="${value}"`,
            ).toContain(value);
          }
          expect(element.hasAttribute("style"), element.tagName).toBe(false);
        }
        expect(robot.outerHTML).not.toMatch(/#[0-9a-f]{3,8}\b|rgb|hsl/i);
      });

      // The hover text sits on top of the label (the same grid cell), so the
      // pill keeps its width: "Ask me anything" (172px) and "Pregúntame algo"
      // (181px) are narrower than "Chatea con Fluxbot" (209px).
      it("as a pill, shows launcherHover in place of the label on hover", async () => {
        addHomePage(0);
        await renderLauncher();
        const launcher = getLauncher();
        expectPill(launcher);

        const shown = within(label(launcher)).getByText("TEST LAUNCHER");
        const onHover = within(label(launcher)).getByText(
          "TEST LAUNCHER HOVER",
        );
        expect(shown.classList.contains("group-hover:invisible")).toBe(true);
        expect(onHover.classList.contains("invisible")).toBe(true);
        expect(onHover.classList.contains("group-hover:visible")).toBe(true);
        for (const element of [shown, onHover]) {
          expect(element.classList.contains("col-start-1")).toBe(true);
          expect(element.classList.contains("row-start-1")).toBe(true);
        }
        expect(shown.parentElement).toBe(onHover.parentElement);
        expect(shown.parentElement!.classList.contains("grid")).toBe(true);
      });

      // Screen readers keep one name, whatever the mouse does: the button's
      // aria-label is the dictionary label in both shapes, and the hover text
      // is hidden from them.
      it.each([
        ["pill", 0],
        ["circle", 1200],
      ] as const)(
        "as a %s, keeps its name for screen readers: the hover text is hidden from them",
        async (_, scrollY) => {
          addHomePage(scrollY);
          await renderLauncher();
          const launcher = getLauncher(); // found by the name "TEST LAUNCHER"
          expect(launcher.getAttribute("aria-label")).toBe("TEST LAUNCHER");
          const onHover = within(launcher).getByText("TEST LAUNCHER HOVER");
          expect(onHover.getAttribute("aria-hidden")).toBe("true");
        },
      );

      // In the circle the label is folded away, and the hover text with it:
      // only the icon changes.
      it("as a circle, keeps the hover text folded away with the label", async () => {
        addHomePage(1200);
        await renderLauncher();
        const launcher = getLauncher();
        expectCircle(launcher);
        const onHover = within(launcher).getByText("TEST LAUNCHER HOVER");
        expect(label(launcher).contains(onHover)).toBe(true);
        expectLabelFolded(launcher);
      });

      // FLU-125: phones can't hover, so on touch screens the launcher plays
      // the hover look by itself, on a loop (useLauncherPeek.ts): 3s normal
      // at first, then 3s peek, 7s normal, 3s peek…, on the pill and the
      // circle alike, paused while the chat is open (7s normal first when
      // it closes). The button gets data-peek, and every group-hover: class has a
      // group-data-peek: twin. CSS does the rest, so these check the classes.
      describe("the peek on touch screens (FLU-125)", () => {
        // The device: can it hover? Reduced motion? Narrower than 48rem for
        // the chat window too, like a phone. Returns a switch for reduced
        // motion, for turning it on midway.
        function stubDevice({ hover = false, reducedMotion = false } = {}) {
          const device = { reducedMotion };
          vi.stubGlobal("matchMedia", (query: string) => ({
            matches:
              (query === "(hover: none)" && !hover) ||
              (query === "(prefers-reduced-motion: reduce)" &&
                device.reducedMotion),
            media: query,
            addEventListener: () => {},
            removeEventListener: () => {},
          }));
          return device;
        }

        // Fake timers from the start, so the waits are counted exactly. The
        // health check answers straight away (no findBy: it polls with real
        // timers).
        async function renderWithFakeTimers(
          checkHealth: () => Promise<boolean> = async () => true,
        ) {
          vi.useFakeTimers();
          const view = render(
            <ChatLauncher text={text} locale="en" checkHealth={checkHealth} />,
          );
          await act(async () => {}); // the health check answers
          return view;
        }

        function wait(ms: number) {
          act(() => {
            vi.advanceTimersByTime(ms);
          });
        }

        function isPeeking() {
          return getLauncher().hasAttribute("data-peek");
        }

        // Checks one cycle from now: normal for `normal` ms, then the peek
        // for 3s, then normal again.
        function expectCycle(normal: number) {
          wait(normal - 1);
          expect(isPeeking(), `still normal just before ${normal}ms`).toBe(
            false,
          );
          wait(1);
          expect(isPeeking(), `peeking at ${normal}ms`).toBe(true);
          wait(PEEK_DURATION - 1);
          expect(isPeeking(), "still peeking just before 3s").toBe(true);
          wait(1);
          expect(isPeeking(), "normal again after 3s").toBe(false);
        }
        // The first cycle: 3s normal. Every one after it: 7s normal.
        const expectFirstCycle = () => expectCycle(INITIAL_DELAY);
        const expectOneCycle = () => expectCycle(PEEK_REST);

        afterEach(() => {
          vi.useRealTimers();
        });

        describe("on a touch screen", () => {
          beforeEach(() => stubDevice());

          it("loops: 3s normal, 3s peek, then 7s normal, 3s peek…", async () => {
            addHomePage(0);
            await renderWithFakeTimers();
            expectPill(getLauncher());
            expect(isPeeking()).toBe(false);

            expectFirstCycle();
            expectOneCycle(); // the second peek, after 7s
            expectOneCycle(); // and on
            expect(getLauncher().getAttribute("data-peek")).toBeNull();
            wait(PEEK_REST);
            expect(getLauncher().getAttribute("data-peek")).toBe("");
          });

          it("keeps its name (chat.launcher) during the peek, on both shapes", async () => {
            const scrollTo = addHomePage(0);
            await renderWithFakeTimers();
            wait(INITIAL_DELAY);
            expect(isPeeking()).toBe(true);
            expectPill(getLauncher());
            expect(getLauncher().getAttribute("aria-label")).toBe(
              "TEST LAUNCHER",
            );
            // Nothing new for screen readers: the hover text stays hidden.
            expect(
              screen
                .getByText("TEST LAUNCHER HOVER")
                .getAttribute("aria-hidden"),
            ).toBe("true");

            scrollTo(2000); // over "We Are Flux": the circle
            scroll();
            wait(PEEK_DURATION + PEEK_REST);
            expect(isPeeking()).toBe(true);
            expectCircle(getLauncher());
            expect(getLauncher().getAttribute("aria-label")).toBe(
              "TEST LAUNCHER",
            );
          });

          // Same as hover: the robot for the bubble, "Ask me anything" for
          // the label. Both texts share one grid cell, so the pill doesn't
          // jump (see "hover: the robot icon").
          it("shows the robot and the hover text, like hovering", async () => {
            addHomePage(0);
            await renderWithFakeTimers();
            const launcher = getLauncher();
            const pairs: [Element, string, string][] = [
              [
                launcher.querySelector('[data-icon="chat"]')!,
                "group-hover:hidden",
                "group-data-peek:hidden",
              ],
              [
                launcher.querySelector('[data-icon="robot"]')!,
                "group-hover:block",
                "group-data-peek:block",
              ],
              [
                screen.getByText("TEST LAUNCHER"),
                "group-hover:invisible",
                "group-data-peek:invisible",
              ],
              [
                screen.getByText("TEST LAUNCHER HOVER"),
                "group-hover:visible",
                "group-data-peek:visible",
              ],
            ];
            for (const [element, hover, peek] of pairs) {
              expect(element.classList.contains(hover), hover).toBe(true);
              expect(element.classList.contains(peek), peek).toBe(true);
            }
            // And the sweep: the white pill's hover look (Button.tsx).
            for (const name of [
              "data-peek:before:translate-x-0",
              "data-peek:before:translate-y-0",
              "data-peek:ring-1",
              "data-peek:text-brand-white",
              "data-peek:ring-brand-white",
            ]) {
              expect(launcher.classList.contains(name), name).toBe(true);
            }
          });

          // The black circle, like its desktop hover: the sand-to-white
          // sweep, a black robot and a black ring.
          it("plays on the black circle too, with the robot and its own sweep", async () => {
            addHomePage(2000); // over "We Are Flux"
            await renderWithFakeTimers();
            const launcher = getLauncher();
            expectCircle(launcher);
            expectBlack(launcher);

            expectFirstCycle();
            wait(PEEK_REST);
            expect(isPeeking()).toBe(true);
            expectCircle(launcher); // no label unfolds
            expect(
              launcher
                .querySelector('[data-icon="robot"]')!
                .classList.contains("group-data-peek:block"),
            ).toBe(true);
            for (const name of [
              "before:to-brand-white",
              "data-peek:before:translate-x-0",
              "data-peek:before:translate-y-0",
              "data-peek:ring-1",
              "data-peek:text-brand-black",
              "data-peek:ring-brand-black",
            ]) {
              expect(launcher.classList.contains(name), name).toBe(true);
            }
          });

          it("keeps looping while the visitor scrolls between the pill and the circle", async () => {
            const scrollTo = addHomePage(0);
            await renderWithFakeTimers();
            expectFirstCycle();

            scrollTo(2000);
            scroll();
            expectCircle(getLauncher());
            expectOneCycle();

            scrollTo(0);
            scroll();
            expectPill(getLauncher());
            expectOneCycle();
          });

          it("counts from when the launcher shows, after the health check", async () => {
            addHomePage(0);
            let answer!: (up: boolean) => void;
            await renderWithFakeTimers(
              () => new Promise((resolve) => (answer = resolve)),
            );
            wait(30_000); // the health check is slow
            await act(async () => answer(true));

            expectFirstCycle(); // 3s from when it shows
            expectOneCycle();
          });

          it.each([
            ["during the first wait", INITIAL_DELAY - 1],
            ["during the first peek", INITIAL_DELAY],
            ["during a later peek", INITIAL_DELAY + PEEK_DURATION + PEEK_REST],
          ])(
            "pauses while the chat is open (opened %s), then starts again with 7s normal when it closes",
            async (_, before) => {
              addHomePage(0);
              await renderWithFakeTimers();
              wait(before);

              fireEvent.click(getLauncher());
              expect(getLauncher().getAttribute("aria-expanded")).toBe("true");
              expect(isPeeking()).toBe(false);
              wait(60_000); // no peek while it's open
              expect(isPeeking()).toBe(false);

              // Closed: the full 7s normal first, not 3s, so it doesn't peek
              // straight away at someone who has just closed the chat.
              fireEvent.click(getLauncher());
              expect(isPeeking()).toBe(false);
              wait(INITIAL_DELAY);
              expect(isPeeking()).toBe(false);
              expectCycle(PEEK_REST - INITIAL_DELAY); // the rest of the 7s
              expectOneCycle();
            },
          );

          it("stops the loop if reduced motion is turned on during a 7s wait", async () => {
            const device = stubDevice();
            addHomePage(0);
            await renderWithFakeTimers();
            expectFirstCycle();
            wait(PEEK_REST - 1);

            device.reducedMotion = true;
            wait(1);
            expect(isPeeking()).toBe(false);
            wait(60_000);
            expect(isPeeking()).toBe(false);
          });

          it.each([
            ["while it waits", 0],
            ["during a peek", INITIAL_DELAY],
          ])(
            "clears its timer when the launcher goes away %s",
            async (_, before) => {
              addHomePage(0);
              const { unmount } = await renderWithFakeTimers();
              wait(before);
              expect(vi.getTimerCount()).toBeGreaterThan(0);

              unmount();
              expect(vi.getTimerCount()).toBe(0);
            },
          );
        });

        it.each([
          ["on a screen that can hover (desktop)", { hover: true }],
          ["with reduced motion", { reducedMotion: true }],
        ])("never plays %s, on either shape", async (_, device) => {
          stubDevice(device);
          const scrollTo = addHomePage(0);
          await renderWithFakeTimers();
          wait(60_000);
          expect(isPeeking()).toBe(false);
          scrollTo(2000);
          scroll();
          wait(60_000);
          expect(isPeeking()).toBe(false);
          expect(getLauncher().getAttribute("aria-label")).toBe(
            "TEST LAUNCHER",
          );
        });

        it("never plays without matchMedia (very old browsers)", async () => {
          addHomePage(0);
          await renderWithFakeTimers();
          wait(60_000);
          expect(isPeeking()).toBe(false);
        });
      });
    });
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

    // Press Tab enough times to go round the whole window (close, the two
    // quick replies (C4, FLU-108), input, Send, and back round through the
    // page) and remember everything that got focus.
    const reached = new Set<Element | null>();
    for (let i = 0; i < 10; i++) {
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
    for (const chip of ["TEST CHIP SCHEDULE", "TEST CHIP PRICING"]) {
      expect(reached).toContain(screen.getByRole("button", { name: chip }));
    }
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
