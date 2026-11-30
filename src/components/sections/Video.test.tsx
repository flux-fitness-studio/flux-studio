// Unit tests for the Video section: its title, the settings that let the video play
// by itself (phones block it unless it's muted and inline), and waiting to load
// until people scroll to it.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";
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
    expect(container.querySelector("video")?.hasAttribute("data-dark")).toBe(
      true,
    );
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

  it("doesn't download when the page opens", () => {
    const { container } = render(
      <Video dict={en.video} src={src} poster={poster} />,
    );
    const video = container.querySelector("video");
    expect(video?.getAttribute("preload")).toBe("none");
    expect(video?.autoplay).toBe(false);
    act(() => scrollToVideo(false));
    expect(play).not.toHaveBeenCalled();
  });

  it("starts playing when people scroll to it, only once", () => {
    render(<Video dict={en.video} src={src} poster={poster} />);
    act(() => scrollToVideo(true));
    expect(play).toHaveBeenCalledTimes(1);
    expect(disconnect).toHaveBeenCalled();
  });

  it("shows a still photo until it plays", () => {
    const { container } = render(
      <Video dict={en.video} src={src} poster={poster} />,
    );
    const video = container.querySelector("video");
    expect(video?.getAttribute("poster")).toBe(poster);
  });
});
