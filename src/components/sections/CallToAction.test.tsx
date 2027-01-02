// Unit tests for CallToAction: the closing band with a studio photo, View
// schedule and See prices (FLU-109). Fake text, so a label typed straight into
// the component can't pass (CONTRIBUTING.md, "Text"). jsdom doesn't do CSS, so
// layout is checked by class names.
// Visit us (the map, address, phone, hours, WhatsApp and Get directions)
// sits at the top of it when the Studio details are published (01-02).
// The WhatsApp button always opens WhatsApp, even when the Flux chat is up
// (12-21). From FLU-91 it opened the chat window instead (C4), which was
// confusing right under the phone number, next to the chat button.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ChatLauncher } from "@/components/layout/ChatLauncher";
import en from "@/dictionaries/en.json";
import { CallToAction } from "./CallToAction";
import { studio } from "@/lib/site";

const dict = {
  ...en.callToAction,
  title: "TEST TITLE",
  schedule: "TEST SCHEDULE",
  cta: "TEST PRICES",
  photoAlt: "TEST PHOTO",
};

const details = {
  phone: "+52 111 222 3333",
  address: {
    street: "TEST STREET 1",
    city: "TEST CITY",
    region: "TEST STATE",
    postalCode: "12345",
  },
  hoursLines: ["TEST HOURS LINE 1", "TEST HOURS LINE 2"],
  hours: [],
};

// What the Home page passes: the Visit us text and the Studio details.
const visitUs = { dict: en.about, details };

// Where the buttons go: the page passes its language's Schedule and Pricing.
const hrefs = { scheduleHref: "/en/schedule", pricesHref: "/en/pricing" };

describe("CallToAction", () => {
  // Phones: a card-title size, since a 64px heading was far too big for one
  // sentence (12-03). Desktop: 40px, so it holds its own next to the photo, but
  // not the 64px section-title size.
  it("shows the line at a card-title size on phones and 40px on desktop", () => {
    render(<CallToAction dict={dict} {...hrefs} />);
    const classes = screen.getByText("TEST TITLE").classList;
    expect(classes.contains("text-heading-3")).toBe(true);
    expect(classes.contains("md:text-heading-2")).toBe(true);
    expect(classes.contains("md:text-heading-2-lg")).toBe(false);
  });

  // Our own Schedule and Pricing pages (FLU-142/144), in the same tab.
  it.each([
    ["View schedule", "TEST SCHEDULE", "/en/schedule"],
    ["See prices", "TEST PRICES", "/en/pricing"],
  ])(
    "has a %s button to the page it's given, in the same tab",
    (_name, label, url) => {
      render(<CallToAction dict={dict} {...hrefs} />);
      const button = screen.getByRole("link", { name: label });
      expect(button.getAttribute("href")).toBe(url);
      expect(button.hasAttribute("target")).toBe(false);
    },
  );

  it("makes View schedule the main (filled) button and See prices outlined", () => {
    render(<CallToAction dict={dict} {...hrefs} />);
    const schedule = screen.getByRole("link", { name: "TEST SCHEDULE" });
    const prices = screen.getByRole("link", { name: "TEST PRICES" });
    expect(schedule.classList.contains("bg-brand-black")).toBe(true);
    expect(prices.classList.contains("border-2")).toBe(true);
    expect(prices.classList.contains("bg-brand-black")).toBe(false);
  });

  it("puts the buttons one above the other on phones and in a row on desktop", () => {
    render(<CallToAction dict={dict} {...hrefs} />);
    const row = screen.getByRole("link", { name: "TEST SCHEDULE" })
      .parentElement as HTMLElement;
    for (const name of ["grid", "w-full", "md:flex", "md:w-auto"]) {
      expect(row.classList.contains(name), `missing class ${name}`).toBe(true);
    }
  });

  // The photo is on every screen (12-21): above the line on phones, on the
  // right on desktop. The text comes first in the code, so screen readers read
  // the line before the photo.
  it("shows the studio photo above the text on phones and after it on desktop", () => {
    render(<CallToAction dict={dict} {...hrefs} />);
    const photo = screen.getByRole("img", { name: "TEST PHOTO" });
    const box = photo.parentElement as HTMLElement;
    expect(box.classList.contains("hidden")).toBe(false);
    expect(box.classList.contains("order-first")).toBe(true);
    expect(box.classList.contains("md:order-none")).toBe(true);
    expect(screen.getByText("TEST TITLE").compareDocumentPosition(photo)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
  });

  // Desktop: inside the same 1200px column and 40px margins as every other
  // section, so the photo doesn't run to the edge of very wide screens (12-21).
  // Phones: no margins, so the photo goes across the whole screen.
  it("keeps the band inside the page's 1200px column on desktop", () => {
    const { container } = render(<CallToAction dict={dict} {...hrefs} />);
    const section = container.querySelector("section") as HTMLElement;
    const column = section.firstElementChild as HTMLElement;
    expect(section.classList.contains("md:px-gutter-lg")).toBe(true);
    expect(section.classList.contains("px-gutter")).toBe(false);
    for (const name of ["md:max-w-content", "md:mx-auto"]) {
      expect(column.classList.contains(name), `missing class ${name}`).toBe(
        true,
      );
    }
  });

  // Desktop: white space under the band, so the photo stops before the
  // Footer instead of running into it (FLU-112). 48px: 96px looked like too
  // much (12-24). Phones keep no bottom padding: the text is last there and
  // already has its own.
  it("leaves white space between the photo and the Footer on desktop", () => {
    const { container } = render(<CallToAction dict={dict} {...hrefs} />);
    const section = container.querySelector("section") as HTMLElement;
    expect(section.classList.contains("md:pb-section")).toBe(true);
    expect(section.classList.contains("md:pb-section-lg")).toBe(false);
    expect(section.classList.contains("pb-section")).toBe(false);
  });

  // At 768px two buttons don't fit side by side in half the screen, and their
  // text wrapped onto two lines. flex-wrap moves See prices underneath instead.
  it("lets See prices move under View schedule on desktop when they don't fit", () => {
    render(<CallToAction dict={dict} {...hrefs} />);
    const row = screen.getByRole("link", { name: "TEST SCHEDULE" })
      .parentElement as HTMLElement;
    expect(row.classList.contains("md:flex-wrap")).toBe(true);
  });

  // Phones: a 4:3 photo across the screen, kept by a spacer (padding in % is
  // a share of the width), not aspect-[4/3].
  it("keeps the photo 4:3 on phones", () => {
    render(<CallToAction dict={dict} {...hrefs} />);
    const box = screen.getByRole("img", { name: "TEST PHOTO" })
      .parentElement as HTMLElement;
    expect(box.classList.contains("aspect-[4/3]")).toBe(false);
    expect(box.querySelector(".pt-\\[75\\%\\]")).not.toBeNull();
  });

  // Desktop: a square box (padding 100% of the width). The photo is a tall
  // 2:3 shot: a wide 4:3 box showed only a strip of it, slicing through her
  // legs, and a 4:5 box was taller than needed (12-24). A square still fits
  // her whole body, with a little off the top and bottom.
  it("shows the photo as a square on desktop", () => {
    render(<CallToAction dict={dict} {...hrefs} />);
    const box = screen.getByRole("img", { name: "TEST PHOTO" })
      .parentElement as HTMLElement;
    expect(box.querySelector(".md\\:pt-\\[100\\%\\]")).not.toBeNull();
  });

  // Desktop: smaller than half the 1200px column (01-02, Kanami: "It doesn't
  // need to be this big"). At most 448px (max-w-md) instead of 600px, centred
  // up and down beside the text, on the right edge of the column. Still a
  // square, so her whole body fits (a 4:3 box cut through her legs, 12-24).
  it("keeps the photo at most 448px on desktop, centred beside the text", () => {
    render(<CallToAction dict={dict} {...hrefs} />);
    const photo = screen.getByRole("img", { name: "TEST PHOTO" });
    const box = photo.parentElement as HTMLElement;
    for (const name of [
      "md:w-full",
      "md:max-w-md",
      "md:self-center",
      "md:justify-self-end",
    ]) {
      expect(box.classList.contains(name), `missing class ${name}`).toBe(true);
    }
    // The browser downloads a photo no bigger than it shows.
    expect(photo.getAttribute("sizes")).toBe(
      "(min-width: 768px) min(50vw, 448px), 100vw",
    );
  });

  // Without Visit us (the Classes page, or no Studio details), the band
  // starts at the top, as before: the section above gives the space.
  it("adds no space above the band without Visit us", () => {
    render(<CallToAction dict={dict} {...hrefs} />);
    const band = screen.getByText("TEST TITLE").parentElement
      ?.parentElement as HTMLElement;
    expect(band.classList.contains("pt-section")).toBe(false);
    expect(band.classList.contains("md:pt-section-lg")).toBe(false);
  });

  // Her head near the top of the photo, not a strip of mirror above her
  // (12-24): 60% down on phones (the wide 4:3 box), 70% on desktop (the
  // square), so her whole body fits from head to mat.
  it("crops the photo so her head is near the top", () => {
    render(<CallToAction dict={dict} {...hrefs} />);
    const classes = screen.getByRole("img", { name: "TEST PHOTO" }).classList;
    expect(classes.contains("object-[center_60%]")).toBe(true);
    expect(classes.contains("md:object-[center_70%]")).toBe(true);
  });

  it("is white, so sand stays for the Footer", () => {
    const { container } = render(<CallToAction dict={dict} {...hrefs} />);
    const section = container.querySelector("section");
    expect(section?.className).toContain("bg-brand-white");
    expect(section?.className).not.toContain("bg-brand-sand");
  });

  // Visit us (FLU-68, moved here from About on 01-02): fixed text from the
  // dictionary (still under "about"), the phone, address and hours from
  // Sanity, the map and Maps link from src/lib/site.ts.
  describe("Visit us", () => {
    it("shows the Visit us title", () => {
      render(<CallToAction dict={dict} {...hrefs} visitUs={visitUs} />);
      screen.getByRole("heading", { level: 2, name: en.about.visitTitle });
    });

    it("shows the address and opening hours headings", () => {
      render(<CallToAction dict={dict} {...hrefs} visitUs={visitUs} />);
      screen.getByRole("heading", { level: 3, name: en.about.address });
      screen.getByRole("heading", { level: 3, name: en.about.hours });
    });

    it("shows the street, then the city, state and postal code", () => {
      render(<CallToAction dict={dict} {...hrefs} visitUs={visitUs} />);
      screen.getByText("TEST STREET 1", { exact: false });
      screen.getByText("TEST CITY, TEST STATE 12345", { exact: false });
    });

    it("shows each line of opening hours", () => {
      render(<CallToAction dict={dict} {...hrefs} visitUs={visitUs} />);
      for (const line of details.hoursLines) screen.getByText(line);
    });

    it("links the phone number so a tap calls it", () => {
      render(<CallToAction dict={dict} {...hrefs} visitUs={visitUs} />);
      const phone = screen.getByRole("link", { name: details.phone });
      expect(phone.getAttribute("href")).toBe("tel:+521112223333");
    });

    it("shows a map with a title, loaded only when scrolled near", () => {
      render(<CallToAction dict={dict} {...hrefs} visitUs={visitUs} />);
      const map = screen.getByTitle(en.about.mapTitle);
      expect(map.tagName).toBe("IFRAME");
      expect(map.getAttribute("loading")).toBe("lazy");
    });

    it("links Get directions to the studio on Google Maps", () => {
      render(<CallToAction dict={dict} {...hrefs} visitUs={visitUs} />);
      const directions = screen.getByRole("link", {
        name: en.about.directions,
      });
      expect(directions.getAttribute("href")).toBe(studio.googleMapsUrl);
    });

    // The owner confirmed the phone number is also on WhatsApp (12-04).
    it("links the WhatsApp button to the studio's WhatsApp, in a new tab", () => {
      render(<CallToAction dict={dict} {...hrefs} visitUs={visitUs} />);
      const chat = screen.getByRole("link", { name: en.about.whatsapp });
      expect(chat.getAttribute("href")).toBe("https://wa.me/521112223333");
      expect(chat.getAttribute("target")).toBe("_blank");
    });

    // Even with the Flux chat up, the WhatsApp button opens WhatsApp, not the
    // chat window (12-21). Visitors who want Fluxbot have the chat button.
    describe("WhatsApp button with the Flux chat on the page", () => {
      // Fake text, so a label typed straight into a component can't pass.
      const visitDict = { ...en.about, whatsapp: "TEST WHATSAPP" };
      const chatText = {
        launcher: "TEST LAUNCHER",
        launcherHover: "TEST LAUNCHER HOVER",
        title: "TEST CHAT TITLE",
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

      // Records, for each click, whether the browser would still follow the
      // link (open WhatsApp). A listener on window runs after React's, so it
      // sees whether anything stopped the link.
      let followedLink: boolean[];
      function recordClicks(event: MouseEvent) {
        followedLink.push(!event.defaultPrevented);
        event.preventDefault(); // jsdom can't open a new tab anyway
      }
      beforeEach(() => {
        followedLink = [];
        window.addEventListener("click", recordClicks);
      });
      afterEach(() => {
        window.removeEventListener("click", recordClicks);
      });

      function whatsappButton() {
        return screen.getByRole("link", { name: "TEST WHATSAPP" });
      }

      // The closing section and the chat launcher, the way the home page
      // has them (the launcher is in the layout, beside the page).
      function renderWithLauncher(
        checkHealth: (signal: AbortSignal) => Promise<boolean>,
      ) {
        return render(
          <>
            <CallToAction
              dict={dict}
              {...hrefs}
              visitUs={{ dict: visitDict, details }}
            />
            <ChatLauncher
              text={chatText}
              locale="en"
              checkHealth={checkHealth}
            />
          </>,
        );
      }

      // Lets the health check's answer reach React.
      async function settle() {
        await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
      }

      it.each(["a click", "Enter from the keyboard"])(
        "opens WhatsApp, not the chat window, with %s when the chat is up",
        async (how) => {
          renderWithLauncher(async () => true);
          await screen.findByRole("button", { name: "TEST LAUNCHER" });
          const user = userEvent.setup();

          if (how === "a click") {
            await user.click(whatsappButton());
          } else {
            whatsappButton().focus();
            await user.keyboard("{Enter}");
          }
          await settle();

          expect(followedLink).toEqual([true]);
          expect(screen.queryByRole("dialog")).toBeNull();
        },
      );

      it("opens WhatsApp when the chat is down", async () => {
        const check = vi.fn(async () => false);
        renderWithLauncher(check);
        await waitFor(() => expect(check).toHaveBeenCalled());
        await settle();

        await userEvent.setup().click(whatsappButton());

        expect(followedLink).toEqual([true]);
        expect(screen.queryByRole("dialog")).toBeNull();
      });
    });

    // Puts the map with the closing call to action (01-02): Visit us first,
    // then the photo and the line, all in one <section>, so nothing (like
    // the FAQ) can end up between them.
    it("comes before the photo and the line, in the same section", () => {
      render(<CallToAction dict={dict} {...hrefs} visitUs={visitUs} />);
      const title = screen.getByRole("heading", { name: en.about.visitTitle });
      const map = screen.getByTitle(en.about.mapTitle);
      const line = screen.getByText("TEST TITLE");
      const photo = screen.getByRole("img", { name: "TEST PHOTO" });
      for (const after of [line, photo]) {
        expect(map.compareDocumentPosition(after)).toBe(
          Node.DOCUMENT_POSITION_FOLLOWING,
        );
      }
      expect(title.closest("section")).toBe(line.closest("section"));
    });

    // Phones: the section has no side margins (the photo goes edge to edge),
    // so Visit us adds its own 20px, and 48px above and below. Desktop: the
    // section's 40px margins and the 1200px column, and 96px above and below,
    // like Section.
    it("keeps phone margins, and the 1200px column on desktop", () => {
      render(<CallToAction dict={dict} {...hrefs} visitUs={visitUs} />);
      const block = screen.getByRole("heading", { name: en.about.visitTitle })
        .parentElement?.parentElement as HTMLElement;
      for (const name of [
        "px-gutter",
        "py-section",
        "md:px-0",
        "md:py-section-lg",
        "md:mx-auto",
        "md:max-w-content",
      ]) {
        expect(block.classList.contains(name), `missing class ${name}`).toBe(
          true,
        );
      }
    });

    // The map sat right on top of the photo (01-02, Kanami on the PR #121
    // preview). Now the band adds the top padding of a section: with Visit
    // us's bottom padding, the same gap as between any two sections (96px
    // on phones, 192px on desktop).
    it("leaves a section's gap between the map and the band", () => {
      render(<CallToAction dict={dict} {...hrefs} visitUs={visitUs} />);
      const band = screen.getByText("TEST TITLE").parentElement
        ?.parentElement as HTMLElement;
      for (const name of ["pt-section", "md:pt-section-lg"]) {
        expect(band.classList.contains(name), `missing class ${name}`).toBe(
          true,
        );
      }
    });

    // No Studio details entry published yet, or a page that doesn't pass
    // them (the Classes page): no half-empty Visit us, the band as before.
    it("is left out without the studio details, and the band still shows", () => {
      const { container } = render(<CallToAction dict={dict} {...hrefs} />);
      expect(
        screen.queryByRole("heading", { name: en.about.visitTitle }),
      ).toBeNull();
      expect(screen.queryByTitle(en.about.mapTitle)).toBeNull();
      screen.getByText("TEST TITLE");
      screen.getByRole("link", { name: "TEST SCHEDULE" });
      const section = container.querySelector("section") as HTMLElement;
      expect(
        section.firstElementChild?.classList.contains("md:max-w-content"),
      ).toBe(true);
    });
  });
});
