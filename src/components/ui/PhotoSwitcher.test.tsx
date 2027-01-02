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

  // A swipe: the finger goes down at one point and lifts at another.
  // changedTouches is where the browser puts the finger that moved.
  function swipe(
    element: HTMLElement,
    from: { x: number; y: number },
    to: { x: number; y: number },
  ) {
    fireEvent.touchStart(element, {
      changedTouches: [{ clientX: from.x, clientY: from.y }],
    });
    fireEvent.touchEnd(element, {
      changedTouches: [{ clientX: to.x, clientY: to.y }],
    });
  }

  it("shows the next photo on a swipe left", () => {
    render(<PhotoSwitcher photos={photos} nextLabel="Next photo" />);
    const button = screen.getByRole("button", { name: "Next photo" });
    swipe(button, { x: 200, y: 100 }, { x: 100, y: 100 });
    expect(visiblePhoto()).toBe("SECOND PHOTO");
  });

  it("shows the previous photo on a swipe right, wrapping to the last", () => {
    render(<PhotoSwitcher photos={photos} nextLabel="Next photo" />);
    const button = screen.getByRole("button", { name: "Next photo" });
    swipe(button, { x: 100, y: 100 }, { x: 200, y: 100 });
    expect(visiblePhoto()).toBe("THIRD PHOTO");
  });

  // Scrolling the page up or down must not switch photos.
  it("doesn't switch on a mostly up-and-down move", () => {
    render(<PhotoSwitcher photos={photos} nextLabel="Next photo" />);
    const button = screen.getByRole("button", { name: "Next photo" });
    swipe(button, { x: 200, y: 100 }, { x: 190, y: 250 });
    expect(visiblePhoto()).toBe("FIRST PHOTO");
  });

  // Some browsers send a click after a swipe. Counting it too would skip a
  // photo.
  it("doesn't count the click after a swipe as a tap", () => {
    render(<PhotoSwitcher photos={photos} nextLabel="Next photo" />);
    const button = screen.getByRole("button", { name: "Next photo" });
    swipe(button, { x: 200, y: 100 }, { x: 100, y: 100 });
    fireEvent.click(button);
    expect(visiblePhoto()).toBe("SECOND PHOTO");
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
