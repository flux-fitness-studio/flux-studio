// useOverChatPill: should the chat launcher be a pill right now? (FLU-108)
// True while the launcher is over a section marked data-chat-pill: the whole
// Hero at the top of the home page, its video and the hook under it (FLU-141). False everywhere else:
// - from "We Are Flux" (About) down, even over dark sections like the
//   Classes photo (being over something dark isn't enough on its own)
// - on pages without those sections (Policies, Privacy)
// It measures the same point as useOverDark (the middle of the launcher), so
// the launcher turns black and shrinks at the same moment, where the video
// ends and About starts.
// Separate from useOverHero.ts on purpose: the Header uses that one to turn
// white halfway down the Hero, which is a different point.
// - Checks again whenever the page scrolls, the window changes size, or the
//   page changes under it (moving to another page)
// Tests: ChatLauncher.test.tsx ("shape and placement")

import { RefObject, useCallback, useSyncExternalStore } from "react";

// Is the middle of the launcher over a data-chat-pill section?
function isOverChatPill(wrapper: HTMLElement | null): boolean {
  const button = wrapper?.querySelector("a, button");
  let x: number;
  let y: number;
  if (button) {
    const { top, height, left, width } = button.getBoundingClientRect();
    x = left + width / 2;
    y = top + height / 2;
  } else {
    // Not on the page yet (its very first render): use the bottom right
    // corner, where it's about to appear, so it doesn't start as the wrong
    // shape and then animate into the right one.
    x = window.innerWidth - 50;
    y = window.innerHeight - 50;
  }
  return [...document.querySelectorAll("[data-chat-pill]")].some((element) => {
    const { top, bottom, left, right } = element.getBoundingClientRect();
    return top <= y && bottom >= y && left <= x && right >= x;
  });
}

// Same triggers as useOverDark: the launcher stays on screen when the visitor
// moves to another page, so the page can change under it without a scroll.
function subscribe(onChange: () => void) {
  window.addEventListener("scroll", onChange, { passive: true });
  window.addEventListener("resize", onChange);
  const observer = new MutationObserver(onChange);
  observer.observe(document.body, { childList: true, subtree: true });
  return () => {
    window.removeEventListener("scroll", onChange);
    window.removeEventListener("resize", onChange);
    observer.disconnect();
  };
}

// wrapperRef: the element around the launcher (the same one useOverDark
// measures). On the server there's no screen, so false; the launcher only
// shows in the browser anyway, once the health check has answered.
export function useOverChatPill(wrapperRef: RefObject<HTMLElement | null>) {
  const getOverChatPill = useCallback(
    () => isOverChatPill(wrapperRef.current),
    [wrapperRef],
  );
  return useSyncExternalStore(subscribe, getOverChatPill, () => false);
}
