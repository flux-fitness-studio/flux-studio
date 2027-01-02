import { afterEach, describe, expect, it, vi } from "vitest";
import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { fitcoPackagesUrl, fitcoScheduleUrl } from "@/lib/site";
import { Header } from "./Header";

// The page the visitor is on. null: what usePathname gives outside Next.js,
// the way these tests ran before the Classes link (FLU-118).
let currentPath: string | null = null;
vi.mock("next/navigation", () => ({ usePathname: () => currentPath }));

const menuLabels = { open: "Open menu", close: "Close menu" };

// Adds a fake Hero and says where it is on the screen. jsdom doesnt do
// layout, so every real position would be 0 (same trick as ChatLauncher.test.tsx)
function addHero(top: number) {
  const hero = document.createElement("section");
  hero.setAttribute("data-hero", "");
  document.body.append(hero);
  const spy = vi.spyOn(hero, "getBoundingClientRect");
  const place = (t: number) => {
    spy.mockReturnValue({ top: t, height: 800 } as DOMRect);
  };
  place(top);
  return place;
}

// Pretends the visitor scrolled, so the Header checks the Hero again
function scroll() {
  act(() => {
    window.dispatchEvent(new Event("scroll"));
  });
}

function renderWithFakeLabels() {
  return render(
    <Header
      locale="en"
      classesLabel="TEST CLASSES"
      coachesLabel="TEST COACHES"
      scheduleLabel="TEST SCHEDULE"
      pricesLabel="TEST PRICES"
      joinLabel="TEST JOIN"
      menuLabels={menuLabels}
    />,
  );
}

describe("Header", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    currentPath = null;
    document.querySelectorAll("[data-hero").forEach((el) => {
      el.remove();
    });
  });

  it("shows the logo linking to the home page in the current language", () => {
    render(
      <Header
        locale="es"
        classesLabel="Classes"
        coachesLabel="Coaches"
        scheduleLabel="Schedule"
        pricesLabel="Prices"
        joinLabel="Join Flux"
        menuLabels={menuLabels}
      />,
    );
    const logo = screen.getByRole("link", { name: "Flux Fitness Studio" });
    expect(logo.getAttribute("href")).toBe("/es");
  });
  it("turns white halfway down the Hero", () => {
    const place = addHero(0);
    render(
      <Header
        locale="en"
        classesLabel="Classes"
        coachesLabel="Coaches"
        scheduleLabel="Schedule"
        pricesLabel="Prices"
        joinLabel="Join Flux"
        menuLabels={menuLabels}
      />,
    );
    place(-400);
    scroll();
    expect(screen.getByRole("banner").className).toContain("bg-brand-white");
  });
  it("turns clear again when scrolling back up", () => {
    const place = addHero(-400);
    render(
      <Header
        locale="en"
        classesLabel="Classes"
        coachesLabel="Coaches"
        scheduleLabel="Schedule"
        pricesLabel="Prices"
        joinLabel="Join Flux"
        menuLabels={menuLabels}
      />,
    );
    place(-100);
    scroll();
    expect(screen.getByRole("banner").className).toContain("bg-transparent");
  });
  it("is white on a page without a Hero", () => {
    render(
      <Header
        locale="en"
        classesLabel="Classes"
        coachesLabel="Coaches"
        scheduleLabel="Schedule"
        pricesLabel="Prices"
        joinLabel="Join Flux"
        menuLabels={menuLabels}
      />,
    );
    expect(screen.getByRole("banner").className).toContain("bg-brand-white");
  });
  // Our own Schedule and Pricing pages (FLU-142/144), in the same tab: Fitco
  // only opens from there, for the booking or purchase itself. Fake text, so
  // a label typed straight into the component can't pass.
  it.each([
    ["Schedule", "TEST SCHEDULE", "/en/schedule"],
    ["Prices", "TEST PRICES", "/en/pricing"],
    ["Join Flux", "TEST JOIN", "/en/schedule"],
  ])("%s goes to our own page, in the same tab", (_name, label, url) => {
    renderWithFakeLabels();
    const link = screen.getByRole("link", { name: label });
    expect(link.getAttribute("href")).toBe(url);
    expect(link.hasAttribute("target")).toBe(false);
  });

  it("sends no link to Fitco", () => {
    renderWithFakeLabels();
    for (const link of screen.getAllByRole("link")) {
      expect(link.getAttribute("href")).not.toBe(fitcoScheduleUrl);
      expect(link.getAttribute("href")).not.toBe(fitcoPackagesUrl);
    }
  });
  // New order (01-02, like BLOK): Classes, Schedule, Prices, Coaches, then
  // Wellness when it's published.
  // The language toggle comes first in the phone menu (01-02), with a thin
  // line under it, then the pages.
  it("has the language toggle, then Classes, Schedule, Prices and Coaches in the phone menu, but not Join Flux", async () => {
    renderWithFakeLabels();
    const button = screen.getByRole("button", { name: "Open menu" });
    await userEvent.click(button);
    // The menu's own wrapper, so the desktop row doesn't count.
    const menu = within(button.parentElement as HTMLElement);
    const links = menu.getAllByRole("link").map((link) => link.textContent);
    expect(links).toEqual([
      "EN",
      "ES",
      "TEST CLASSES",
      "TEST SCHEDULE",
      "TEST PRICES",
      "TEST COACHES",
    ]);
  });

  it("puts a thin sand line between the toggle and the pages in the phone menu", async () => {
    renderWithFakeLabels();
    const button = screen.getByRole("button", { name: "Open menu" });
    await userEvent.click(button);
    const menu = within(button.parentElement as HTMLElement);
    const es = menu.getByRole("link", { name: "ES" });
    const classes = menu.getByRole("link", { name: "TEST CLASSES" });
    const line = button.parentElement!.querySelector("[data-menu-divider]")!;
    expect(line.getAttribute("aria-hidden")).toBe("true");
    expect(line.className).toContain("h-px");
    expect(line.className).toContain("bg-brand-sand");
    expect(es.compareDocumentPosition(line)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
    expect(line.compareDocumentPosition(classes)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
  });

  // FLU-118: a Classes link to our own Classes page, in the desktop row and
  // in the phone menu. It's on this site, so it opens in the same tab.
  describe("the Classes link (FLU-118)", () => {
    function renderIn(locale: "en" | "es") {
      return render(
        <Header
          locale={locale}
          classesLabel="TEST CLASSES"
          coachesLabel="TEST COACHES"
          scheduleLabel="TEST SCHEDULE"
          pricesLabel="TEST PRICES"
          joinLabel="TEST JOIN"
          menuLabels={menuLabels}
        />,
      );
    }

    // The desktop row's link, and the phone menu's once it's open.
    async function bothClassesLinks() {
      const desktop = screen.getByRole("link", { name: "TEST CLASSES" });
      const button = screen.getByRole("button", { name: "Open menu" });
      await userEvent.click(button);
      const phone = within(button.parentElement as HTMLElement).getByRole(
        "link",
        { name: "TEST CLASSES" },
      );
      expect(phone).not.toBe(desktop);
      return [desktop, phone];
    }

    it.each(["en", "es"] as const)(
      "links to /%s/classes in the same tab, on desktop and in the phone menu",
      async (locale) => {
        currentPath = `/${locale}`;
        renderIn(locale);
        for (const link of await bothClassesLinks()) {
          expect(link.getAttribute("href")).toBe(`/${locale}/classes`);
          expect(link.hasAttribute("target")).toBe(false);
        }
      },
    );

    it("comes first, before Schedule and Prices, on desktop", () => {
      renderIn("en");
      const classes = screen.getByRole("link", { name: "TEST CLASSES" });
      const schedule = screen.getByRole("link", { name: "TEST SCHEDULE" });
      expect(
        classes.compareDocumentPosition(schedule) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    });

    // Active state: on the Classes page, the link says it's the current page
    // (aria-current="page", underlined like the current language).
    it.each(["en", "es"] as const)(
      "marks Classes as the current page on /%s/classes, in both places",
      async (locale) => {
        currentPath = `/${locale}/classes`;
        renderIn(locale);
        for (const link of await bothClassesLinks()) {
          expect(link.getAttribute("aria-current")).toBe("page");
          expect(link.classList.contains("aria-[current=page]:underline")).toBe(
            true,
          );
        }
      },
    );

    it.each(["/en", "/en/policies", "/en/classes-old"])(
      "doesn't mark Classes as the current page on %s",
      async (path) => {
        currentPath = path;
        renderIn("en");
        for (const link of await bothClassesLinks()) {
          expect(link.hasAttribute("aria-current")).toBe(false);
        }
      },
    );

    // Schedule and Prices are our own pages now (FLU-142/144).
    it.each([
      ["/en/schedule", "TEST SCHEDULE"],
      ["/en/pricing", "TEST PRICES"],
    ])("marks only its own link as the current page on %s", (path, name) => {
      currentPath = path;
      renderIn("en");
      for (const other of ["TEST SCHEDULE", "TEST PRICES"]) {
        const link = screen.getByRole("link", { name: other });
        expect(link.getAttribute("aria-current")).toBe(
          other === name ? "page" : null,
        );
      }
    });
  });
  // FLU-127: a Coaches link to our own Coaches page, right after Classes,
  // in the desktop row and in the phone menu. Same tab, like Classes.
  describe("the Coaches link (FLU-127)", () => {
    function renderIn(locale: "en" | "es") {
      return render(
        <Header
          locale={locale}
          classesLabel="TEST CLASSES"
          coachesLabel="TEST COACHES"
          scheduleLabel="TEST SCHEDULE"
          pricesLabel="TEST PRICES"
          joinLabel="TEST JOIN"
          menuLabels={menuLabels}
        />,
      );
    }

    async function bothCoachesLinks() {
      const desktop = screen.getByRole("link", { name: "TEST COACHES" });
      const button = screen.getByRole("button", { name: "Open menu" });
      await userEvent.click(button);
      const phone = within(button.parentElement as HTMLElement).getByRole(
        "link",
        { name: "TEST COACHES" },
      );
      expect(phone).not.toBe(desktop);
      return [desktop, phone];
    }

    it.each(["en", "es"] as const)(
      "links to /%s/coaches in the same tab, on desktop and in the phone menu",
      async (locale) => {
        currentPath = `/${locale}`;
        renderIn(locale);
        for (const link of await bothCoachesLinks()) {
          expect(link.getAttribute("href")).toBe(`/${locale}/coaches`);
          expect(link.hasAttribute("target")).toBe(false);
        }
      },
    );

    it("comes after Schedule and Prices", () => {
      renderIn("en");
      const names = screen
        .getAllByRole("link")
        .map((link) => link.textContent)
        .filter((name) => name?.startsWith("TEST "));
      expect(names.slice(0, 4)).toEqual([
        "TEST CLASSES",
        "TEST SCHEDULE",
        "TEST PRICES",
        "TEST COACHES",
      ]);
    });

    it.each(["en", "es"] as const)(
      "marks Coaches (and not Classes) as the current page on /%s/coaches",
      async (locale) => {
        currentPath = `/${locale}/coaches`;
        renderIn(locale);
        for (const link of await bothCoachesLinks()) {
          expect(link.getAttribute("aria-current")).toBe("page");
          expect(link.classList.contains("aria-[current=page]:underline")).toBe(
            true,
          );
        }
        for (const link of screen.getAllByRole("link", {
          name: "TEST CLASSES",
        })) {
          expect(link.hasAttribute("aria-current")).toBe(false);
        }
      },
    );

    it.each(["/en", "/en/classes", "/en/coaches-old"])(
      "doesn't mark Coaches as the current page on %s",
      async (path) => {
        currentPath = path;
        renderIn("en");
        for (const link of await bothCoachesLinks()) {
          expect(link.hasAttribute("aria-current")).toBe(false);
        }
      },
    );
  });

  // FLU-130: Wellness, the last link, only once its page is published
  // (layout.tsx passes wellnessLabel then).
  describe("the Wellness link (FLU-130)", () => {
    function renderIn(locale: "en" | "es", wellnessLabel?: string) {
      return render(
        <Header
          locale={locale}
          classesLabel="TEST CLASSES"
          coachesLabel="TEST COACHES"
          scheduleLabel="TEST SCHEDULE"
          pricesLabel="TEST PRICES"
          wellnessLabel={wellnessLabel}
          joinLabel="TEST JOIN"
          menuLabels={menuLabels}
        />,
      );
    }

    async function bothWellnessLinks() {
      const desktop = screen.getByRole("link", { name: "TEST WELLNESS" });
      const button = screen.getByRole("button", { name: "Open menu" });
      await userEvent.click(button);
      const phone = within(button.parentElement as HTMLElement).getByRole(
        "link",
        { name: "TEST WELLNESS" },
      );
      expect(phone).not.toBe(desktop);
      return [desktop, phone];
    }

    it.each(["en", "es"] as const)(
      "links to /%s/wellness in the same tab, on desktop and in the phone menu",
      async (locale) => {
        currentPath = `/${locale}`;
        renderIn(locale, "TEST WELLNESS");
        for (const link of await bothWellnessLinks()) {
          expect(link.getAttribute("href")).toBe(`/${locale}/wellness`);
          expect(link.hasAttribute("target")).toBe(false);
        }
      },
    );

    it("comes last, after Coaches", () => {
      renderIn("en", "TEST WELLNESS");
      const row = screen.getByRole("link", {
        name: "TEST COACHES",
      }).parentElement!;
      expect(
        within(row)
          .getAllByRole("link")
          .map((link) => link.textContent),
      ).toEqual([
        "TEST CLASSES",
        "TEST SCHEDULE",
        "TEST PRICES",
        "TEST COACHES",
        "TEST WELLNESS",
      ]);
    });

    it.each(["en", "es"] as const)(
      "marks Wellness as the current page on /%s/wellness",
      async (locale) => {
        currentPath = `/${locale}/wellness`;
        renderIn(locale, "TEST WELLNESS");
        for (const link of await bothWellnessLinks()) {
          expect(link.getAttribute("aria-current")).toBe("page");
          expect(link.classList.contains("aria-[current=page]:underline")).toBe(
            true,
          );
        }
      },
    );

    it("doesn't mark Wellness as the current page elsewhere", async () => {
      currentPath = "/en/classes";
      renderIn("en", "TEST WELLNESS");
      for (const link of await bothWellnessLinks()) {
        expect(link.hasAttribute("aria-current")).toBe(false);
      }
    });

    // Not published yet: no link anywhere, so nothing leads to "page not
    // found".
    it("isn't there without a label, on desktop or in the phone menu", async () => {
      renderIn("en");
      await userEvent.click(screen.getByRole("button", { name: "Open menu" }));
      expect(
        screen
          .getAllByRole("link")
          .some((link) => link.getAttribute("href") === "/en/wellness"),
      ).toBe(false);
    });

    // With Wellness, the Spanish row only clears the logo at 1024px if
    // things sit a little closer until 1280px (checked in Chrome: 33px).
    it("puts the links a little closer from 1024px to 1279px", () => {
      renderIn("es", "TEST WELLNESS");
      const row = screen.getByRole("link", {
        name: "TEST COACHES",
      }).parentElement!;
      for (const name of ["gap-5", "xl:gap-8"]) {
        expect(row.classList.contains(name), `links: ${name}`).toBe(true);
      }
      const left = row.parentElement!;
      for (const name of ["gap-8", "xl:gap-14"]) {
        expect(left.classList.contains(name), `logo to links: ${name}`).toBe(
          true,
        );
      }
    });
  });

  // Desktop, like BLOK (01-02): the logo, then the links, on the left; only
  // Join Flux and EN/ES on the right.
  it("puts the links beside the logo on the left, and Join Flux and the toggle on the right", () => {
    renderWithFakeLabels();
    const logo = screen.getByRole("img", { name: "Flux Fitness Studio" });
    const row = screen.getByRole("link", {
      name: "TEST COACHES",
    }).parentElement!;
    const left = row.parentElement!;
    expect(left.contains(logo)).toBe(true);
    const join = screen.getByRole("link", { name: "TEST JOIN" });
    const toggle = screen.getAllByRole("link", { name: "EN" })[0];
    expect(left.contains(join)).toBe(false);
    expect(left.contains(toggle)).toBe(false);
    const right = join.closest("header > div:last-child")!;
    expect(right.contains(toggle)).toBe(true);
    expect(right.contains(row)).toBe(false);
    expect(
      logo.compareDocumentPosition(row) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  // FLU-127: the row of links only shows from 1024px (lg:); below that, the
  // menu (☰). jsdom doesn't do CSS, so this checks the classes.
  it("shows the row of links and the language toggle from 1024px, not 768px", () => {
    renderWithFakeLabels();
    const row = screen.getByRole("link", {
      name: "TEST COACHES",
    }).parentElement!;
    expect(row.classList.contains("hidden")).toBe(true);
    expect(row.classList.contains("lg:flex")).toBe(true);
    expect(row.classList.contains("md:flex")).toBe(false);
    const toggle = screen
      .getAllByRole("link", { name: "EN" })[0]
      .closest(".hidden")!;
    expect(toggle.classList.contains("lg:block")).toBe(true);
    expect(toggle.classList.contains("md:block")).toBe(false);
  });

  // Over the Hero: a white outline, so it doesn't look like the white chat
  // pill. On the white bar: solid black with white text, like the chat circle
  // (FLU-110, 12-21: a thin black outline looked weak there).
  it("outlines Join Flux in white over the Hero and fills it black after it", () => {
    const place = addHero(0);
    renderWithFakeLabels();
    const join = screen.getByRole("link", { name: "TEST JOIN" });
    expect(join.classList).toContain("border-brand-white");
    expect(join.classList).not.toContain("bg-brand-white/90");
    place(-400);
    scroll();
    expect(join.classList).toContain("bg-brand-black");
    expect(join.classList).toContain("text-brand-white");
    expect(join.classList).not.toContain("border-brand-black");
  });
  it("shows the language toggle", () => {
    render(
      <Header
        locale="es"
        classesLabel="Classes"
        coachesLabel="Coaches"
        scheduleLabel="Schedule"
        pricesLabel="Prices"
        joinLabel="Join Flux"
        menuLabels={menuLabels}
      />,
    );
    screen.getByRole("link", { name: "ES", current: "page" });
  });
  it("is clear at the top of the Hero", () => {
    addHero(0);
    render(
      <Header
        locale="en"
        classesLabel="Classes"
        coachesLabel="Coaches"
        scheduleLabel="Schedule"
        pricesLabel="Prices"
        joinLabel="Join Flux"
        menuLabels={menuLabels}
      />,
    );
    expect(screen.getByRole("banner").className).toContain("bg-transparent");
  });
  it("turns clear when the Hero appears without a scroll", async () => {
    render(
      <Header
        locale="en"
        classesLabel="Classes"
        coachesLabel="Coaches"
        scheduleLabel="Schedule"
        pricesLabel="Prices"
        joinLabel="Join Flux"
        menuLabels={menuLabels}
      />,
    );
    await act(async () => {
      addHero(0);
    });
    expect(screen.getByRole("banner").className).toContain("bg-transparent");
  });
  it("turns white when the Hero goes away without a scroll", async () => {
    addHero(0);
    render(
      <Header
        locale="en"
        classesLabel="Classes"
        coachesLabel="Coaches"
        scheduleLabel="Schedule"
        pricesLabel="Prices"
        joinLabel="Join Flux"
        menuLabels={menuLabels}
      />,
    );
    await act(async () => {
      document.querySelector("[data-hero]")?.remove();
    });
    expect(screen.getByRole("banner").className).toContain("bg-brand-white");
  });
});
