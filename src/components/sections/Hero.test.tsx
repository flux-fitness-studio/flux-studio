// Tests for the Hero (FLU-141): the class video fills the first screen, then
// the hook on white, centered: a short main heading and one button, Book a
// class.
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
  title: "TEST TITLE",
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

  // Big, and two lines at most: 40px on phones (48px takes three lines on a
  // 375px phone), 72px on tablets, 96px from 1024px (Kanami, 01-02).
  it("uses the hook size for the heading: 40px phones, 72px tablets, 96px desktop", () => {
    renderHero();
    const heading = screen.getByRole("heading", { level: 1 });
    expect(heading.className).toContain("text-heading-2");
    expect(heading.className).toContain("md:text-heading-1-lg");
    expect(heading.className).toContain("lg:text-heading-hero-lg");
  });

  // Only the hook and the button: the small line and the line about the
  // classes left the hero, so it doesn't repeat We are Flux right below it.
  it("shows only the heading and the button under the video", () => {
    const { container } = renderHero();
    expect(container.querySelector("section")?.textContent).toBe(
      "TEST TITLE" + "TEST BOOK",
    );
  });

  it("puts Book a class right under the heading, both centered", () => {
    renderHero();
    const heading = screen.getByRole("heading");
    const book = screen.getByRole("link");
    expect(heading.compareDocumentPosition(book)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
    const column = heading.parentElement;
    expect(column?.contains(book)).toBe(true);
    expect(column?.className).toContain("items-center");
    expect(column?.className).toContain("text-center");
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
    expect(shown.compareDocumentPosition(screen.getByRole("heading"))).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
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

  // The pill is 56px tall, 16px from the screen's bottom on phones and 30px
  // from 768px up; plus a 16px gap. Centered, the button sits right under
  // the pill on phones and tablets when the hero's end is on screen.
  it("leaves room under Book a class for the chat pill: 88px on phones, 104px from 768px", () => {
    renderHero();
    const room = screen.getByRole("link").closest('[class*="pb-[88px]"]');
    expect(room).not.toBeNull();
    expect(room?.className).toContain("md:pb-[104px]");
  });
});
