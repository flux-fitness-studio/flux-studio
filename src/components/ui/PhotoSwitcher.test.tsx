import { describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { PhotoSwitcher } from "./PhotoSwitcher";

const photos = [
  { src: "https://cdn.sanity.io/images/p/d/first.jpg", alt: "FIRST PHOTO" },
  { src: "https://cdn.sanity.io/images/p/d/second.jpg", alt: "SECOND PHOTO" },
  { src: "https://cdn.sanity.io/images/p/d/third.jpg", alt: "THIRD PHOTO" },
];

// The photo a visitor sees right now. The others are in the page too (so a
// tap switches instantly), but hidden from screen readers, so getByRole
// skips them.
function visiblePhoto() {
  return screen.getByRole("img").getAttribute("alt");
}

describe("PhotoSwitcher", () => {
  it("shows the first photo, with its alt text", () => {
    render(<PhotoSwitcher photos={photos} nextLabel="Next photo" />);
    expect(visiblePhoto()).toBe("FIRST PHOTO");
  });

  it("shows the next photo when tapped", () => {
    render(<PhotoSwitcher photos={photos} nextLabel="Next photo" />);
    fireEvent.click(screen.getByRole("button", { name: "Next photo" }));
    expect(visiblePhoto()).toBe("SECOND PHOTO");
  });

  it("goes back to the first photo after the last one", () => {
    render(<PhotoSwitcher photos={photos} nextLabel="Next photo" />);
    const button = screen.getByRole("button", { name: "Next photo" });
    fireEvent.click(button);
    fireEvent.click(button);
    fireEvent.click(button);
    expect(visiblePhoto()).toBe("FIRST PHOTO");
  });

  // The button's label ("Next photo") replaces what's inside it for screen
  // readers, so the photo's alt text is added as the button's description
  // (aria-describedby points to the text that describes it).
  it("describes the photo on top to screen readers, and updates on a tap", () => {
    render(<PhotoSwitcher photos={photos} nextLabel="Next photo" />);
    const button = screen.getByRole("button", { name: "Next photo" });
    const description = () =>
      document.getElementById(button.getAttribute("aria-describedby") ?? "")
        ?.textContent;

    expect(description()).toBe("FIRST PHOTO");
    fireEvent.click(button);
    expect(description()).toBe("SECOND PHOTO");
  });

  it("has no button when there's only one photo", () => {
    render(<PhotoSwitcher photos={[photos[0]]} nextLabel="Next photo" />);
    expect(screen.queryByRole("button")).toBeNull();
    expect(visiblePhoto()).toBe("FIRST PHOTO");
  });

  it("shows the photos in a square frame", () => {
    render(<PhotoSwitcher photos={photos} nextLabel="Next photo" />);
    expect(screen.getByRole("img").parentElement?.className).toContain(
      "aspect-square",
    );
  });
});
