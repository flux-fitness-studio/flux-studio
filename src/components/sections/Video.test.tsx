// Unit tests for the Video section: its title, and the settings that let the
// video play by itself (phones block autoplay unless it's muted and inline).
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import en from "@/dictionaries/en.json";
import { Video } from "./Video";

const src = "/videos/landing-class.mp4";

describe("Video", () => {
  it("shows the section title", () => {
    render(<Video dict={en.video} src={src} />);
    screen.getByRole("heading", { level: 2, name: en.video.title });
  });

  it("shows the title below the video, not on top of it", () => {
    const { container } = render(<Video dict={en.video} src={src} />);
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
    const { container } = render(<Video dict={en.video} src={src} />);
    const video = container.querySelector("video");
    expect(video?.getAttribute("src")).toBe(src);
  });

  it("is marked as dark, so the floating button turns white over it", () => {
    const { container } = render(<Video dict={en.video} src={src} />);
    expect(container.querySelector("video")?.hasAttribute("data-dark")).toBe(
      true,
    );
  });

  it("plays by itself: muted, looping and inline", () => {
    const { container } = render(<Video dict={en.video} src={src} />);
    const video = container.querySelector("video");
    expect(video?.autoplay).toBe(true);
    expect(video?.muted).toBe(true);
    expect(video?.loop).toBe(true);
    expect(video?.hasAttribute("playsinline")).toBe(true);
  });
});
