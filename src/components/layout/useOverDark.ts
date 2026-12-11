// useOverDark: is there a dark section behind this floating button right now?
// Used by the buttons that float over the page ("View schedule" in
// FloatingButton, "Chat with Flux" in ChatLauncher), so they can be white over
// dark sections and photos and black over light ones.
// - Mark anything dark with data-dark (e.g. the Hero)
// - Checks again whenever the page scrolls or the window changes size
// Tests: FloatingButton.test.tsx and ChatLauncher.test.tsx

import { RefObject, useCallback, useSyncExternalStore } from "react";

// Is there a dark section behind the middle of the button? Measures the real
// button (a link or a <button>), because it's shorter on phones (48px) than on
// desktop (64px). Checks left and right too: on desktop the dark Classes photo
// fills only the left column.
function isOverDark(wrapper: HTMLElement | null): boolean {
  const button = wrapper?.querySelector("a, button");
  if (!button) return true; // not on the page yet: it starts on the dark Hero
  const {
    top: buttonTop,
    height,
    left: buttonLeft,
    width,
  } = button.getBoundingClientRect();
  const x = buttonLeft + width / 2;
  const y = buttonTop + height / 2;
  return [...document.querySelectorAll("[data-dark]")].some((element) => {
    const { top, bottom, left, right } = element.getBoundingClientRect();
    return top <= y && bottom >= y && left <= x && right >= x;
  });
}

// Checks again whenever the page scrolls or the window changes size.
function subscribe(onChange: () => void) {
  window.addEventListener("scroll", onChange, { passive: true });
  window.addEventListener("resize", onChange);
  return () => {
    window.removeEventListener("scroll", onChange);
    window.removeEventListener("resize", onChange);
  };
}

// wrapperRef: an element around the button. Returns true when it's over a
// dark section.
export function useOverDark(wrapperRef: RefObject<HTMLElement | null>) {
  const getOverDark = useCallback(
    () => isOverDark(wrapperRef.current),
    [wrapperRef],
  );
  // useSyncExternalStore: React's hook for following something outside React
  // (here, scrolling). The last argument is the answer on the server, where
  // there's no screen: the page starts on the dark Hero, so true.
  return useSyncExternalStore(subscribe, getOverDark, () => true);
}
