// Unit tests for the Video section: its title, the settings that let the video play
// by itself (phones block it unless it's muted and inline), waiting until the rest
// of the page has loaded, and the still photo that covers it until it plays.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import en from "@/dictionaries/en.json";
import { Video } from "./Video";

const src = "/videos/landing-class.mp4";
const poster = "/images/landing-class-poster.webp";

// jsdom (the fake browser the tests use) has no IntersectionObserver and can't play
// videos, so we use stand-ins. scrollToVideo pretends the video came into view.
let scrollToVideo: (isIntersecting: boolean) => void;
const play = vi.fn(() => Promise.resolve());
const disconnect = vi.fn();

beforeEach(() => {
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
        scrollToVideo = (isIntersecting) => callback([{ isIntersecting }]);
      }
      observe() {}
      disconnect = disconnect;
    },
  );
  vi.spyOn(HTMLMediaElement.prototype, "play").mockImplementation(play);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  play.mockClear();
  disconnect.mockClear();
});

describe("Video", () => {
  it("shows the section title", () => {
    render(<Video dict={en.video} src={src} poster={poster} />);
    screen.getByRole("heading", { level: 2, name: en.video.title });
  });

  it("shows the title below the video, not on top of it", () => {
    const { container } = render(
      <Video dict={en.video} src={src} poster={poster} />,
    );
    const title = screen.getByRole("heading", { level: 2 });
    const section = title.closest("section");
    expect(section?.className).toContain("bg-brand-white");
    expect(section?.querySelector("video")).toBeNull();
    // compareDocumentPosition: checks that the title comes after the video.
    const video = container.querySelector("video")!;
    expect(
      video.compareDocumentPosition(title) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("plays the video it is given", () => {
    const { container } = render(
      <Video dict={en.video} src={src} poster={poster} />,
    );
    const video = container.querySelector("video");
    expect(video?.getAttribute("src")).toBe(src);
  });

  it("is marked as dark, so the floating button turns white over it", () => {
    const { container } = render(
      <Video dict={en.video} src={src} poster={poster} />,
    );
    const video = container.querySelector("video");
    expect(video?.closest("[data-dark]")).not.toBeNull();
  });

  it("can play by itself on phones: muted, looping and inline", () => {
    const { container } = render(
      <Video dict={en.video} src={src} poster={poster} />,
    );
    const video = container.querySelector("video");
    expect(video?.muted).toBe(true);
    expect(video?.loop).toBe(true);
    expect(video?.hasAttribute("playsinline")).toBe(true);
  });

  it("waits for the rest of the page to load", () => {
    vi.spyOn(document, "readyState", "get").mockReturnValue("interactive");
    const { container } = render(
      <Video dict={en.video} src={src} poster={poster} />,
    );
    const video = container.querySelector("video");
    expect(video?.getAttribute("preload")).toBe("none");
    expect(video?.autoplay).toBe(false);
    expect(play).not.toHaveBeenCalled();

    act(() => {
      window.dispatchEvent(new Event("load"));
    });
    expect(play).toHaveBeenCalledTimes(1);
  });

  it("starts right away if the page has already loaded", () => {
    vi.spyOn(document, "readyState", "get").mockReturnValue("complete");
    render(<Video dict={en.video} src={src} poster={poster} />);
    expect(play).toHaveBeenCalledTimes(1);
  });

  it("tries again when people scroll to it, in case the phone refused", () => {
    vi.spyOn(document, "readyState", "get").mockReturnValue("complete");
    render(<Video dict={en.video} src={src} poster={poster} />);
    act(() => scrollToVideo(false));
    expect(play).toHaveBeenCalledTimes(1);
    act(() => scrollToVideo(true));
    expect(play).toHaveBeenCalledTimes(2);
  });

  it("keeps the still photo on top until the video is really playing", () => {
    const { container } = render(
      <Video dict={en.video} src={src} poster={poster} />,
    );
    const video = container.querySelector("video")!;
    const still = container.querySelector("img")!;
    expect(decodeURIComponent(still.src)).toContain(poster);
    expect(still.className).toContain("opacity-100");

    // At 0 seconds, nothing has been drawn yet, so the photo has to stay.
    fireEvent.timeUpdate(video);
    expect(still.className).toContain("opacity-100");

    video.currentTime = 0.2;
    fireEvent.timeUpdate(video);
    expect(still.className).toContain("opacity-0");
  });

  it("is 340px tall on phones and 670px on desktop", () => {
    const { container } = render(
      <Video dict={en.video} src={src} poster={poster} />,
    );
    const frame = container.querySelector("video")?.closest("[data-dark]");
    expect(frame?.className).toContain("h-[340px]");
    expect(frame?.className).toContain("md:h-[670px]");
  });
});
