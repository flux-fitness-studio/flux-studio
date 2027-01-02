// Unit tests for the Video section: no title, the settings that let the video play
// by itself (phones block it unless it's muted and inline), waiting until the rest
// of the page has loaded, and the still photo that covers it until it plays.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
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
  it("shows only the video, with no title under it (removed 12-03)", () => {
    render(<Video src={src} poster={poster} />);
    expect(screen.queryByRole("heading")).toBeNull();
  });

  it("plays the video it is given", () => {
    const { container } = render(<Video src={src} poster={poster} />);
    const video = container.querySelector("video");
    expect(video?.getAttribute("src")).toBe(src);
  });

  it("is marked as dark, so the chat button turns white over it", () => {
    const { container } = render(<Video src={src} poster={poster} />);
    const video = container.querySelector("video");
    expect(video?.closest("[data-dark]")).not.toBeNull();
  });

  // FLU-141: the video is now the top of the page. The Header stays clear
  // over its top half (useOverHero.ts), then turns white over the hook.
  it("is marked as the hero, so the Header stays clear over it", () => {
    const { container } = render(<Video src={src} poster={poster} />);
    const frame = container.querySelector("video")?.closest("[data-dark]");
    expect(frame?.hasAttribute("data-hero")).toBe(true);
  });

  // FLU-141: the pill marker is on the whole Hero (video and hook), not
  // just the video (Hero.test.tsx).
  it("leaves the chat pill marker to the Hero around it", () => {
    const { container } = render(<Video src={src} poster={poster} />);
    const frame = container.querySelector("video")?.closest("[data-dark]");
    expect(frame?.hasAttribute("data-chat-pill")).toBe(false);
  });

  // No dark layer over the whole video: only a light fade at the top, so
  // the white Header stays readable over a bright frame.
  it("has only a light fade at the top, behind the Header", () => {
    const { container } = render(<Video src={src} poster={poster} />);
    const fade = container.querySelector('[data-testid="top-fade"]');
    expect(fade?.className).toContain("bg-linear-to-b");
    expect(fade?.className).toContain("top-0");
    expect(fade?.getAttribute("aria-hidden")).toBe("true");
  });

  // It's the first thing on the page now, so its still photo is what
  // visitors see first: load it before anything else.
  it("loads the still photo before other things on the page", () => {
    const { container } = render(<Video src={src} poster={poster} />);
    const still = container.querySelector("img");
    expect(still?.getAttribute("fetchpriority")).toBe("high");
    expect(still?.getAttribute("loading")).toBe("eager");
  });

  it("can play by itself on phones: muted, looping and inline", () => {
    const { container } = render(<Video src={src} poster={poster} />);
    const video = container.querySelector("video");
    expect(video?.muted).toBe(true);
    expect(video?.loop).toBe(true);
    expect(video?.hasAttribute("playsinline")).toBe(true);
  });

  it("waits for the rest of the page to load", () => {
    vi.spyOn(document, "readyState", "get").mockReturnValue("interactive");
    const { container } = render(<Video src={src} poster={poster} />);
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
    render(<Video src={src} poster={poster} />);
    expect(play).toHaveBeenCalledTimes(1);
  });

  it("tries again when people scroll to it, in case the phone refused", () => {
    vi.spyOn(document, "readyState", "get").mockReturnValue("complete");
    render(<Video src={src} poster={poster} />);
    act(() => scrollToVideo(false));
    expect(play).toHaveBeenCalledTimes(1);
    act(() => scrollToVideo(true));
    expect(play).toHaveBeenCalledTimes(2);
  });

  it("keeps the still photo on top until the video is really playing", () => {
    const { container } = render(<Video src={src} poster={poster} />);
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

  // FLU-141: the whole first screen, like BLOK, with nothing peeking below
  // it on phones. lvh is the screen's height with the phone browser's bars
  // hidden (the tallest it gets). +120px on phones: some show the page
  // behind their see-through bottom bar, which lvh doesn't count (the old
  // hero photo did the same).
  it("fills the first screen, with nothing peeking below it on phones", () => {
    const { container } = render(<Video src={src} poster={poster} />);
    const frame = container.querySelector("video")?.closest("[data-dark]");
    expect(frame?.className).toContain("h-[calc(100lvh+120px)]");
    expect(frame?.className).toContain("md:h-lvh");
    expect(frame?.className).not.toContain("h-svh");
  });

  // What goes on the video (the Hero's motto), centered on the part of the
  // screen you see when the page opens.
  it("shows what it's given on the video, centered on the first screen", () => {
    const { container } = render(
      <Video src={src} poster={poster}>
        <p>TEST ON VIDEO</p>
      </Video>,
    );
    const onVideo = screen.getByText("TEST ON VIDEO");
    expect(onVideo.closest("[data-hero]")).not.toBeNull();
    const box = onVideo.parentElement;
    expect(box?.className).toContain("h-svh");
    expect(box?.className).toContain("items-center");
    expect(box?.className).toContain("justify-center");
    expect(container.querySelector("[data-hero]")?.contains(box!)).toBe(true);
  });

  // FLU-71: a tiny pause button in the video's top-right corner. Its label
  // always says what the next tap does (no aria-pressed).
  const labels = { pause: "Pause video", play: "Play video" };

  // The video starts at the top of the page now, under the fixed Header
  // (64px phones, 80px desktop), so the button sits just below it.
  it("puts the pause button just below the Header", () => {
    render(<Video src={src} poster={poster} labels={labels} />);
    const button = screen.getByRole("button", { name: "Pause video" });
    expect(button.className).toContain("top-16");
    expect(button.className).toContain("md:top-20");
  });

  it("has a small Pause video button that pauses it, then Play video plays it again", () => {
    vi.spyOn(document, "readyState", "get").mockReturnValue("complete");
    const pause = vi
      .spyOn(HTMLMediaElement.prototype, "pause")
      .mockImplementation(() => {});
    render(<Video src={src} poster={poster} labels={labels} />);
    expect(play).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: "Pause video" }));
    expect(pause).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: "Play video" }));
    expect(play).toHaveBeenCalledTimes(2);
    screen.getByRole("button", { name: "Pause video" });
  });

  it("stays paused when it scrolls back into view", () => {
    vi.spyOn(document, "readyState", "get").mockReturnValue("complete");
    vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
    render(<Video src={src} poster={poster} labels={labels} />);
    fireEvent.click(screen.getByRole("button", { name: "Pause video" }));
    act(() => scrollToVideo(true));
    expect(play).toHaveBeenCalledTimes(1);
  });

  it("stops when the visitor turns on reduced motion while it's playing", () => {
    vi.spyOn(document, "readyState", "get").mockReturnValue("complete");
    const pause = vi
      .spyOn(HTMLMediaElement.prototype, "pause")
      .mockImplementation(() => {});
    // A fake device setting that can change while the page is open.
    let reduce = false;
    const onChange = new Set<() => void>();
    vi.stubGlobal(
      "matchMedia",
      vi.fn(() => ({
        get matches() {
          return reduce;
        },
        addEventListener: (_: string, listener: () => void) =>
          onChange.add(listener),
        removeEventListener: (_: string, listener: () => void) =>
          onChange.delete(listener),
      })),
    );
    const { container } = render(
      <Video src={src} poster={poster} labels={labels} />,
    );
    // jsdom can't really play, so say it's playing.
    Object.defineProperty(container.querySelector("video")!, "paused", {
      get: () => false,
    });

    act(() => {
      reduce = true;
      onChange.forEach((listener) => listener());
    });
    expect(pause).toHaveBeenCalledTimes(1);
    screen.getByRole("button", { name: "Play video" });
  });

  it("doesn't play by itself when the visitor asked for reduced motion", () => {
    vi.spyOn(document, "readyState", "get").mockReturnValue("complete");
    vi.stubGlobal(
      "matchMedia",
      vi.fn((query: string) => ({
        matches: query === "(prefers-reduced-motion: reduce)",
      })),
    );
    render(<Video src={src} poster={poster} labels={labels} />);
    act(() => scrollToVideo(true));
    expect(play).not.toHaveBeenCalled();
    screen.getByRole("button", { name: "Play video" });
  });
});
