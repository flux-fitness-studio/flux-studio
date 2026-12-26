// useVisualViewport: the part of the screen a visitor can actually see, for
// the chat window on phones (FLU-123).
// When the keyboard opens, iOS Safari doesn't shrink the page: it slides it
// up, so a window pinned with fixed inset-0 loses its header off the top
// (Kanami's iPhone screenshot). window.visualViewport says where the visible
// area is (offsetTop) and how tall it is (height), so the chat can fit
// itself inside it, above the keyboard.
// - active: false (desktop) gives null and listens to nothing.
// - No visualViewport (very old browsers): null, and the chat keeps its
//   plain CSS position.
// - keyboardOpen: the visible area is clearly shorter than the page's own
//   height (more than 150px, a keyboard, not a toolbar). On Android with
//   interactiveWidget "resizes-content" (layout.tsx) the page itself shrinks,
//   so this stays false there and the chat simply fits the smaller page.
// Used by: ChatWindow.tsx. Tests: ChatWindow.test.tsx
import { useCallback, useSyncExternalStore } from "react";

export type VisibleArea = {
  top: number; // px from the top of the page's own viewport
  height: number; // px
  keyboardOpen: boolean;
};

// Shorter than the page by more than this: the keyboard is open.
const KEYBOARD_HEIGHT = 150;

// The numbers as one string, so React can tell when they really changed.
function readSnapshot(): string {
  const viewport = window.visualViewport;
  if (!viewport) return "";
  return [
    viewport.offsetTop,
    viewport.height,
    document.documentElement.clientHeight,
  ].join("|");
}

export function useVisualViewport(active: boolean): VisibleArea | null {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const viewport = window.visualViewport;
      if (!active || !viewport) return () => {};
      viewport.addEventListener("resize", onChange);
      viewport.addEventListener("scroll", onChange);
      window.addEventListener("resize", onChange);
      return () => {
        viewport.removeEventListener("resize", onChange);
        viewport.removeEventListener("scroll", onChange);
        window.removeEventListener("resize", onChange);
      };
    },
    [active],
  );
  // The chat only renders in the browser, so the server snapshot ("") is
  // never used.
  const snapshot = useSyncExternalStore(subscribe, readSnapshot, () => "");
  if (!active || snapshot === "") return null;
  const [top, height, pageHeight] = snapshot.split("|").map(Number);
  return {
    top,
    height,
    keyboardOpen: pageHeight - height > KEYBOARD_HEIGHT,
  };
}
