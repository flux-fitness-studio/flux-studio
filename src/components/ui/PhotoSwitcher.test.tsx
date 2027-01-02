import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { PhotoSwitcher } from "./PhotoSwitcher";

const photos = [
  { src: "https://cdn.sanity.io/images/p/d/first.jpg", alt: "FIRST PHOTO" },
  { src: "https://cdn.sanity.io/images/p/d/second.jpg", alt: "SECOND PHOTO" },
  { src: "https://cdn.sanity.io/images/p/d/third.jpg", alt: "THIRD PHOTO" },
];

// How wide the strip (and so each photo) is in these tests.
const WIDTH = 300;

// jsdom, the fake browser, has no layout and never scrolls. These stand-ins
// act like a browser: every element is WIDTH wide, and scrollTo moves the
// strip and fires a scroll event (a real browser would slide there first).
function scrollStrip(strip: Element, left: number) {
  Object.defineProperty(strip, "scrollLeft", {
    value: left,
    configurable: true,
    writable: true,
  });
  fireEvent.scroll(strip);
}

const originalScrollTo = Object.getOwnPropertyDescriptor(
  Element.prototype,
  "scrollTo",
);
const scrollTo = vi.fn(function (this: Element, options: ScrollToOptions) {
  scrollStrip(this, options.left ?? 0);
});

beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(WIDTH);
  Object.defineProperty(Element.prototype, "scrollTo", {
    value: scrollTo,
    configurable: true,
    writable: true,
  });
});

afterEach(() => {
  vi.restoreAllMocks();
  scrollTo.mockClear();
  if (originalScrollTo) {
    Object.defineProperty(Element.prototype, "scrollTo", originalScrollTo);
  } else {
    delete (Element.prototype as Partial<Element>).scrollTo;
  }
});

// The photo a visitor sees right now. The others are in the page too (side
// by side in the strip), but hidden from screen readers, so getByRole skips
// them.
function visiblePhoto() {
  return screen.getByRole("img").getAttribute("alt");
}

function nextButton() {
  return screen.getByRole("button", { name: "Next photo" });
}

// The sideways strip a finger swipes: the first thing inside the button.
function strip() {
  return nextButton().firstElementChild as HTMLElement;
}

describe("PhotoSwitcher", () => {
  it("shows the first photo, with its alt text", () => {
    render(<PhotoSwitcher photos={photos} nextLabel="Next photo" />);
    expect(visiblePhoto()).toBe("FIRST PHOTO");
  });

  it("shows the next photo when tapped", () => {
    render(<PhotoSwitcher photos={photos} nextLabel="Next photo" />);
    fireEvent.click(nextButton());
    expect(scrollTo).toHaveBeenLastCalledWith({ left: WIDTH });
    expect(visiblePhoto()).toBe("SECOND PHOTO");
  });

  it("goes back to the first photo after the last one", () => {
    render(<PhotoSwitcher photos={photos} nextLabel="Next photo" />);
    const button = nextButton();
    fireEvent.click(button);
    fireEvent.click(button);
    fireEvent.click(button);
    expect(scrollTo).toHaveBeenLastCalledWith({ left: 0 });
    expect(visiblePhoto()).toBe("FIRST PHOTO");
  });

  // The button's label ("Next photo") replaces what's inside it for screen
  // readers, so the photo's alt text is added as the button's description
  // (aria-describedby points to the text that describes it).
  it("describes the photo on top to screen readers, and updates on a tap", () => {
    render(<PhotoSwitcher photos={photos} nextLabel="Next photo" />);
    const button = nextButton();
    const description = () =>
      document.getElementById(button.getAttribute("aria-describedby") ?? "")
        ?.textContent;

    expect(description()).toBe("FIRST PHOTO");
    fireEvent.click(button);
    expect(description()).toBe("SECOND PHOTO");
  });

  // A swipe is the browser scrolling the strip; the photo it lands on is the
  // one on top.
  it("shows the photo the strip is swiped to", () => {
    render(<PhotoSwitcher photos={photos} nextLabel="Next photo" />);
    scrollStrip(strip(), WIDTH * 2);
    expect(visiblePhoto()).toBe("THIRD PHOTO");
  });

  // Mid-swipe, the photo that fills most of the frame counts as on top.
  it("counts the photo that fills most of the frame mid-swipe", () => {
    render(<PhotoSwitcher photos={photos} nextLabel="Next photo" />);
    scrollStrip(strip(), WIDTH * 0.6);
    expect(visiblePhoto()).toBe("SECOND PHOTO");
  });

  // What makes it feel like a swipe. jsdom can't check how it looks, so this
  // checks the classes: a sideways scroll that stops on one photo at a time
  // (snap-always: a fast flick doesn't skip past the next photo), with no
  // scrollbar showing.
  it("is a sideways strip that stops on one whole photo at a time", () => {
    render(<PhotoSwitcher photos={photos} nextLabel="Next photo" />);
    const classes = strip().className.split(" ");
    expect(classes).toEqual(
      expect.arrayContaining([
        "overflow-x-auto",
        "snap-x",
        "snap-mandatory",
        "[scrollbar-width:none]",
        "[&::-webkit-scrollbar]:hidden",
      ]),
    );
    for (const slide of Array.from(strip().children)) {
      expect(slide.className.split(" ")).toEqual(
        expect.arrayContaining([
          "w-full",
          "shrink-0",
          "snap-center",
          "snap-always",
        ]),
      );
    }
  });

  // A tap or dot slides smoothly; with reduced motion it jumps straight there.
  // (scrollTo is called without "behavior", so this CSS decides.)
  it("slides smoothly, except with reduced motion", () => {
    render(<PhotoSwitcher photos={photos} nextLabel="Next photo" />);
    expect(strip().className.split(" ")).toEqual(
      expect.arrayContaining(["scroll-smooth", "motion-reduce:scroll-auto"]),
    );
  });

  it("marks the dot for the photo on top as current", () => {
    render(<PhotoSwitcher photos={photos} nextLabel="Next photo" />);
    const dot = (name: string) => screen.getByRole("button", { name });
    expect(dot("FIRST PHOTO").getAttribute("aria-current")).toBe("true");
    expect(dot("SECOND PHOTO").getAttribute("aria-current")).toBeNull();

    scrollStrip(strip(), WIDTH);
    expect(dot("FIRST PHOTO").getAttribute("aria-current")).toBeNull();
    expect(dot("SECOND PHOTO").getAttribute("aria-current")).toBe("true");
  });

  it("shows a photo when its dot is tapped", () => {
    render(<PhotoSwitcher photos={photos} nextLabel="Next photo" />);
    fireEvent.click(screen.getByRole("button", { name: "THIRD PHOTO" }));
    expect(scrollTo).toHaveBeenLastCalledWith({ left: WIDTH * 2 });
    expect(visiblePhoto()).toBe("THIRD PHOTO");
  });

  it("has no buttons when there's only one photo", () => {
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
