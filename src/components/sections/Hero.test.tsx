// Tests for the Hero (FLU-141): the class video first, then the hook on
// white: a small line, the page's main heading, a line about the studio and
// one button, Book a class.
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import en from "@/dictionaries/en.json";
import { Hero } from "./Hero";

// jsdom (the fake browser the tests use) can't play videos, and the Video has
// its own tests (Video.test.tsx), so here it's a stand-in that says what it
// was given.
vi.mock("./Video", () => ({
  Video: ({ src, poster }: { src: string; poster: string }) => (
    <div data-testid="video" data-src={src} data-poster={poster} />
  ),
}));

const text = {
  eyebrow: "TEST EYEBROW",
  title: "TEST TITLE",
  body: "TEST BODY",
  book: "TEST BOOK",
};
const video = {
  src: "/videos/landing-class.mp4",
  poster: "/images/landing-class-poster.webp",
  labels: { pause: en.motion.pauseVideo, play: en.motion.playVideo },
};
const bookHref = "https://flux.fitcolatam.com/classes";

function renderHero() {
  return render(<Hero text={text} video={video} bookHref={bookHref} />);
}

describe("Hero", () => {
  it("shows the heading as the page's main heading (h1), and the only one", () => {
    renderHero();
    screen.getByRole("heading", { level: 1, name: "TEST TITLE" });
    expect(screen.getAllByRole("heading")).toHaveLength(1);
  });

  // 40px on phones (four lines, so Book a class fits on the first screen),
  // 72px on desktop (Kanami, 01-02).
  it("uses 40px on phones and 72px on desktop for the heading", () => {
    renderHero();
    const heading = screen.getByRole("heading", { level: 1 });
    expect(heading.className).toContain("text-heading-2");
    expect(heading.className).toContain("md:text-heading-1-lg");
  });

  it("shows the small line above the heading as plain text, not a heading", () => {
    renderHero();
    const eyebrow = screen.getByText("TEST EYEBROW");
    expect(eyebrow.tagName).toBe("P");
    expect(eyebrow.compareDocumentPosition(screen.getByRole("heading"))).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
  });

  it("shows the line about the studio under the heading", () => {
    renderHero();
    const body = screen.getByText("TEST BODY");
    expect(screen.getByRole("heading").compareDocumentPosition(body)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
  });

  // One button: the Fitco schedule. Join Flux is in the Header, and the chat
  // button is the second action.
  it("has one button, Book a class, to the Fitco schedule", () => {
    renderHero();
    const links = screen.getAllByRole("link");
    expect(links).toHaveLength(1);
    expect(links[0].textContent).toBe("TEST BOOK");
    expect(links[0].getAttribute("href")).toBe(bookHref);
  });

  // Today's behaviour for Fitco links, until the Fitco round (FLU-143).
  it("opens the Fitco schedule in a new tab, like every Fitco link today", () => {
    renderHero();
    const link = screen.getByRole("link");
    expect(link.getAttribute("target")).toBe("_blank");
    expect(link.getAttribute("rel")).toBe("noopener noreferrer");
  });

  it("shows the class video first, with its still photo", () => {
    renderHero();
    const shown = screen.getByTestId("video");
    expect(shown.dataset.src).toBe(video.src);
    expect(shown.dataset.poster).toBe(video.poster);
    expect(
      shown.compareDocumentPosition(screen.getByText("TEST EYEBROW")),
    ).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  // The motto "Échale Mami Dale Papi" left the hero (Kanami, 01-02).
  it("has no motto", () => {
    renderHero();
    for (const line of ["Échale Mami", "Dale Papi"]) {
      expect(screen.queryByText(line)).toBeNull();
    }
  });

  // FLU-108: the chat button stays a pill over the whole hero, video and
  // text. The video itself is what's dark and what the Header stays clear
  // over (Video.tsx), so the white part is neither.
  it("keeps the chat button a pill over the whole hero", () => {
    const { container } = renderHero();
    const section = container.querySelector("section");
    expect(section?.hasAttribute("data-chat-pill")).toBe(true);
    expect(section?.hasAttribute("data-dark")).toBe(false);
    expect(section?.hasAttribute("data-hero")).toBe(false);
  });

  // 56px chat pill + 16px from the screen's edge + a 16px gap.
  it("leaves 88px under Book a class on phones, so the chat pill never covers it", () => {
    renderHero();
    const book = screen.getByRole("link");
    expect(book.closest('[class*="pb-[88px]"]')).not.toBeNull();
  });
});
