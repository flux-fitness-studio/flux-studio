// Tests for the Hero (FLU-141, like BLOK's homepage): the class video fills
// the first screen with the motto on it, then one left-aligned intro block:
// a huge hook line, the page's main heading (the keyword H1, smaller), a
// short paragraph and two buttons, Book a class and See prices.
import { describe, it, expect, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import en from "@/dictionaries/en.json";
import { Hero } from "./Hero";

// jsdom (the fake browser the tests use) can't play videos, and the Video has
// its own tests (Video.test.tsx), so here it's a stand-in that says what it
// was given and shows what goes on it (the motto).
vi.mock("./Video", () => ({
  Video: ({
    src,
    poster,
    children,
  }: {
    src: string;
    poster: string;
    children?: React.ReactNode;
  }) => (
    <div data-testid="video" data-src={src} data-poster={poster}>
      {children}
    </div>
  ),
}));

const text = {
  motto: ["TEST MOTTO 1", "TEST MOTTO 2"] as [string, string],
  hook: "TEST HOOK",
  title: "TEST TITLE",
  body: "TEST BODY",
  book: "TEST BOOK",
  prices: "TEST PRICES",
};
const video = {
  src: "/videos/landing-class.mp4",
  poster: "/images/landing-class-poster.webp",
  labels: { pause: en.motion.pauseVideo, play: en.motion.playVideo },
};
const bookHref = "https://flux.fitcolatam.com/classes";
const pricesHref = "https://flux.fitcolatam.com/plans";

function renderHero() {
  return render(
    <Hero
      text={text}
      video={video}
      bookHref={bookHref}
      pricesHref={pricesHref}
    />,
  );
}

describe("Hero", () => {
  it("shows the class video first, with its still photo", () => {
    renderHero();
    const shown = screen.getByTestId("video");
    expect(shown.dataset.src).toBe(video.src);
    expect(shown.dataset.poster).toBe(video.poster);
    expect(shown.compareDocumentPosition(screen.getByText("TEST HOOK"))).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
  });

  // The motto is back, on the video (Kanami, 01-02). Spanish on every page.
  describe("the motto on the video", () => {
    it("shows both lines on the video", () => {
      renderHero();
      const onVideo = within(screen.getByTestId("video"));
      onVideo.getByText("TEST MOTTO 1");
      onVideo.getByText("TEST MOTTO 2");
    });

    // Not a heading: the page's only h1 is the keyword heading below.
    // lang="es": screen readers say it with a Spanish voice, even on /en.
    // translate="no": Google Translate leaves it as it is.
    it("is plain Spanish text that translators leave alone", () => {
      renderHero();
      const motto = screen.getByText("TEST MOTTO 1").closest("p");
      expect(motto).not.toBeNull();
      expect(motto?.getAttribute("lang")).toBe("es");
      expect(motto?.getAttribute("translate")).toBe("no");
      expect(motto?.contains(screen.getByText("TEST MOTTO 2"))).toBe(true);
    });

    // As large as the old hero motto: 48px phones, 96px desktop.
    it("is as large as the old hero motto", () => {
      renderHero();
      const motto = screen.getByText("TEST MOTTO 1").closest("p");
      expect(motto?.className).toContain("font-heading");
      expect(motto?.className).toContain("text-heading-1");
      expect(motto?.className).toContain("md:text-heading-hero-lg");
    });

    // Readable on a bright frame without darkening the whole video.
    it("has soft shading only behind the motto", () => {
      renderHero();
      const shade = screen.getByTestId("motto-shade");
      expect(shade.className).toContain("radial-gradient");
      expect(shade.className).not.toContain("inset-0");
    });
  });

  describe("the intro block under the video", () => {
    it("shows the hook line as huge plain text, not a heading", () => {
      renderHero();
      const hook = screen.getByText("TEST HOOK");
      expect(hook.tagName).toBe("P");
      expect(hook.className).toContain("text-heading-2");
      expect(hook.className).toContain("md:text-heading-1-lg");
      expect(hook.className).toContain("lg:text-heading-hero-lg");
    });

    // The keyword heading for Google, smaller, under the hook.
    it("has the keyword heading as the page's only h1, under the hook", () => {
      renderHero();
      const h1 = screen.getByRole("heading", { level: 1, name: "TEST TITLE" });
      expect(screen.getAllByRole("heading")).toHaveLength(1);
      expect(h1.className).toContain("text-heading-3");
      expect(screen.getByText("TEST HOOK").compareDocumentPosition(h1)).toBe(
        Node.DOCUMENT_POSITION_FOLLOWING,
      );
    });

    it("shows the paragraph under the heading", () => {
      renderHero();
      const body = screen.getByText("TEST BODY");
      expect(body.tagName).toBe("P");
      expect(screen.getByRole("heading").compareDocumentPosition(body)).toBe(
        Node.DOCUMENT_POSITION_FOLLOWING,
      );
    });

    // Left-aligned in the 1200px content column, like BLOK (not centered).
    it("is left-aligned in the content column", () => {
      renderHero();
      const block = screen.getByText("TEST HOOK").parentElement;
      expect(block?.className).toContain("max-w-content");
      expect(block?.className).toContain("items-start");
      expect(block?.className).not.toContain("text-center");
    });

    it("has two buttons: Book a class (Fitco schedule), then See prices (Fitco packages)", () => {
      renderHero();
      const links = screen.getAllByRole("link");
      expect(links.map((link) => link.textContent)).toEqual([
        "TEST BOOK",
        "TEST PRICES",
      ]);
      expect(links[0].getAttribute("href")).toBe(bookHref);
      expect(links[1].getAttribute("href")).toBe(pricesHref);
    });

    // Primary black, then the outlined secondary, like the CTA section.
    it("makes See prices the secondary button", () => {
      renderHero();
      const book = screen.getByRole("link", { name: "TEST BOOK" });
      const prices = screen.getByRole("link", { name: "TEST PRICES" });
      expect(book.className).toContain("bg-brand-black");
      expect(prices.className).not.toContain("bg-brand-black");
    });

    // Phones: stacked, full width. 768px up: side by side (like CallToAction).
    it("stacks the buttons full width on phones and puts them side by side from 768px", () => {
      renderHero();
      const row = screen.getByRole("link", { name: "TEST BOOK" }).parentElement;
      expect(
        row?.contains(screen.getByRole("link", { name: "TEST PRICES" })),
      ).toBe(true);
      expect(row?.className).toContain("grid");
      expect(row?.className).toContain("w-full");
      expect(row?.className).toContain("md:flex");
    });

    // Today's behaviour for Fitco links, until the Fitco round (FLU-143).
    it("opens both Fitco links in a new tab, like every Fitco link today", () => {
      renderHero();
      for (const link of screen.getAllByRole("link")) {
        expect(link.getAttribute("target")).toBe("_blank");
        expect(link.getAttribute("rel")).toBe("noopener noreferrer");
      }
    });
  });

  // FLU-108: the chat button stays a pill over the whole hero, video and
  // text. The video itself is what's dark and what the Header stays clear
  // over (Video.tsx), so the section around it is neither.
  it("keeps the chat button a pill over the whole hero", () => {
    const { container } = renderHero();
    const section = container.querySelector("section");
    expect(section?.hasAttribute("data-chat-pill")).toBe(true);
    expect(section?.hasAttribute("data-dark")).toBe(false);
    expect(section?.hasAttribute("data-hero")).toBe(false);
  });

  // The pill is 56px tall, 16px from the screen's bottom on phones and 30px
  // from 768px up; plus a 16px gap. At the end of the hero it sits right
  // under the buttons on phones and tablets.
  it("leaves room under the buttons for the chat pill: 88px on phones, 104px from 768px", () => {
    renderHero();
    const room = screen
      .getByRole("link", { name: "TEST PRICES" })
      .closest('[class*="pb-[88px]"]');
    expect(room).not.toBeNull();
    expect(room?.className).toContain("md:pb-[104px]");
  });
});
