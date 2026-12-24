// About: the title, intro and photos come from Sanity (getAbout); only the
// photo button's label comes from the dictionary. Visit us gets the phone,
// address and hours from Sanity too (getStudioDetails).
// The WhatsApp button always opens WhatsApp, even when the Flux chat is up
// (12-21). From FLU-91 it opened the chat window instead (C4), which was
// confusing right under the phone number, next to the chat button.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ChatLauncher } from "@/components/layout/ChatLauncher";
import en from "@/dictionaries/en.json";
import { studio } from "@/lib/site";
import { About } from "./About";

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

const content = {
  title: "TEST TITLE",
  intro: "TEST INTRO",
  photos: [
    { src: "https://cdn.sanity.io/images/p/d/first.jpg", alt: "FIRST PHOTO" },
    { src: "https://cdn.sanity.io/images/p/d/second.jpg", alt: "SECOND PHOTO" },
  ],
};

describe("About", () => {
  it("shows the title from Sanity as the section heading", () => {
    render(<About dict={en.about} content={content} details={details} />);
    screen.getByRole("heading", { level: 2, name: "TEST TITLE" });
  });

  it("shows the intro", () => {
    render(<About dict={en.about} content={content} details={details} />);
    screen.getByText("TEST INTRO");
  });

  // Section intros are Title + Intro only (decided 12-03).
  it("doesn't show the small 'About us' label", () => {
    render(<About dict={en.about} content={content} details={details} />);
    expect(screen.queryByText(en.about.label)).toBeNull();
  });

  it("shows the first photo, with a button to see the next one", () => {
    render(<About dict={en.about} content={content} details={details} />);
    expect(screen.getByRole("img").getAttribute("alt")).toBe("FIRST PHOTO");
    screen.getByRole("button", { name: en.about.nextPhoto });
  });

  // Visit us (FLU-68): fixed text from the dictionary, the phone, address and
  // hours from Sanity, the map and Maps link from src/lib/site.ts.
  describe("Visit us", () => {
    it("shows the Visit us title", () => {
      render(<About dict={en.about} content={content} details={details} />);
      screen.getByRole("heading", { level: 2, name: en.about.visitTitle });
    });

    it("shows the address and opening hours headings", () => {
      render(<About dict={en.about} content={content} details={details} />);
      screen.getByRole("heading", { level: 3, name: en.about.address });
      screen.getByRole("heading", { level: 3, name: en.about.hours });
    });

    it("shows the street, then the city, state and postal code", () => {
      render(<About dict={en.about} content={content} details={details} />);
      screen.getByText("TEST STREET 1", { exact: false });
      screen.getByText("TEST CITY, TEST STATE 12345", { exact: false });
    });

    it("shows each line of opening hours", () => {
      render(<About dict={en.about} content={content} details={details} />);
      for (const line of details.hoursLines) screen.getByText(line);
    });

    it("links the phone number so a tap calls it", () => {
      render(<About dict={en.about} content={content} details={details} />);
      const phone = screen.getByRole("link", { name: details.phone });
      expect(phone.getAttribute("href")).toBe("tel:+521112223333");
    });

    it("shows a map with a title, loaded only when scrolled near", () => {
      render(<About dict={en.about} content={content} details={details} />);
      const map = screen.getByTitle(en.about.mapTitle);
      expect(map.tagName).toBe("IFRAME");
      expect(map.getAttribute("loading")).toBe("lazy");
    });

    it("links Get directions to the studio on Google Maps", () => {
      render(<About dict={en.about} content={content} details={details} />);
      const directions = screen.getByRole("link", {
        name: en.about.directions,
      });
      expect(directions.getAttribute("href")).toBe(studio.googleMapsUrl);
    });

    // The owner confirmed the phone number is also on WhatsApp (12-04).
    it("links the WhatsApp button to the studio's WhatsApp, in a new tab", () => {
      render(<About dict={en.about} content={content} details={details} />);
      const chat = screen.getByRole("link", { name: en.about.whatsapp });
      expect(chat.getAttribute("href")).toBe("https://wa.me/521112223333");
      expect(chat.getAttribute("target")).toBe("_blank");
    });

    // Even with the Flux chat up, the WhatsApp button opens WhatsApp, not the
    // chat window (12-21). Visitors who want Fluxbot have the chat button.
    describe("WhatsApp button with the Flux chat on the page", () => {
      // Fake text, so a label typed straight into a component can't pass.
      const dict = { ...en.about, whatsapp: "TEST WHATSAPP" };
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

      // The About section and the chat launcher, the way the home page has
      // them (the launcher is in the layout, beside the page).
      function renderWithLauncher(
        checkHealth: (signal: AbortSignal) => Promise<boolean>,
      ) {
        return render(
          <>
            <About dict={dict} content={content} details={details} />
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

    // No Studio details entry published yet (null): no half-empty Visit us.
    it("is left out when the studio details aren't published", () => {
      render(<About dict={en.about} content={content} details={null} />);
      expect(
        screen.queryByRole("heading", { name: en.about.visitTitle }),
      ).toBeNull();
      expect(screen.queryByTitle(en.about.mapTitle)).toBeNull();
      // About us still shows.
      screen.getByRole("heading", { name: "TEST TITLE" });
    });
  });
});
