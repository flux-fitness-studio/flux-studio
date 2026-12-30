// ArchPhoto: a 4:5 photo with the Wellness page's arched top (FLU-130).
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { ArchPhoto } from "./ArchPhoto";

const src = "https://cdn.sanity.io/images/p/d/test-photo.jpg";

describe("ArchPhoto", () => {
  it("shows the photo with its alt text, filling the frame", () => {
    render(<ArchPhoto src={src} alt="TEST PHOTO" sizes="100vw" />);
    const photo = screen.getByRole("img", { name: "TEST PHOTO" });
    expect(decodeURIComponent(photo.getAttribute("src")!)).toContain(
      "test-photo.jpg",
    );
    expect(photo.classList.contains("object-cover")).toBe(true);
    expect(photo.getAttribute("sizes")).toBe("100vw");
  });

  it("is 4:5 with the mock-up's arch-top corners", () => {
    render(<ArchPhoto src={src} alt="TEST PHOTO" sizes="100vw" />);
    const frame = screen.getByRole("img").parentElement!.classList;
    expect(frame.contains("aspect-4/5")).toBe(true);
    expect(frame.contains("overflow-hidden")).toBe(true);
    expect(
      frame.contains("rounded-[50%_50%_16px_16px/40%_40%_16px_16px]"),
    ).toBe(true);
  });

  it("loads lazily, unless it's eager (the hero)", () => {
    const { unmount } = render(
      <ArchPhoto src={src} alt="TEST LAZY" sizes="100vw" />,
    );
    expect(
      screen.getByRole("img", { name: "TEST LAZY" }).getAttribute("loading"),
    ).toBe("lazy");
    unmount();
    render(<ArchPhoto src={src} alt="TEST EAGER" sizes="100vw" eager />);
    expect(
      screen.getByRole("img", { name: "TEST EAGER" }).getAttribute("loading"),
    ).toBe("eager");
  });

  // Treatment photos (Kanami's PR #112 review): the photo grows inside the
  // arch on hover; the arch itself stays still.
  it("zooms the photo 3% over 700ms on hover with zoomOnHover", () => {
    render(<ArchPhoto src={src} alt="TEST PHOTO" sizes="100vw" zoomOnHover />);
    const photo = screen.getByRole("img").classList;
    for (const name of [
      "transition-transform",
      "duration-700",
      "ease-out",
      "group-hover/arch:scale-[1.03]",
      "motion-reduce:transition-none",
      "motion-reduce:group-hover/arch:scale-100",
    ]) {
      expect(photo.contains(name), name).toBe(true);
    }
    const frame = screen.getByRole("img").parentElement!.classList;
    expect(frame.contains("group/arch")).toBe(true);
    expect(frame.contains("overflow-hidden")).toBe(true);
    expect(
      [...frame].some((name) => /hover:|shadow|translate|scale/.test(name)),
    ).toBe(false);
  });

  it("doesn't zoom without zoomOnHover", () => {
    render(<ArchPhoto src={src} alt="TEST PHOTO" sizes="100vw" />);
    const photo = screen.getByRole("img");
    expect([...photo.classList].some((name) => name.includes("scale"))).toBe(
      false,
    );
    expect(photo.parentElement!.classList.contains("group/arch")).toBe(false);
  });
});
