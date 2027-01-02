// useOverHero: is the visitor still in the top half of the Hero?
// Used by the Header: clear over the top half of the Hero, white after.
// Since FLU-141 data-hero is on the homepage's class video (Video.tsx), not
// the whole Hero, so the Header turns white before the hook's white part.
// (The chat launcher used it too until FLU-108. It now stays a pill over the
// Hero and the video, a different point, with useOverChatPill.ts.)
// - Pages without a Hero (no data-hero on the page): false
// - Checks again whenever the page scrolls, the window changes size, or the
//   page changes under it (moving to the home page, where the Hero appears)
// Tests: Header.test.tsx

import { useSyncExternalStore } from "react";

// Past half the Hero once its top has gone up more than half its height.
function isOverHero(): boolean {
  const hero = document.querySelector("[data-hero]");
  if (!hero) return false;
  const { top, height } = hero.getBoundingClientRect();
  return top > -height / 2;
}

// The page can change without a scroll (the Header and the chat launcher stay
// on screen between pages), so it also watches the page's content.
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

// onServer: the answer on the server, which can't measure the page. The
// Header guesses from the URL (the home page has the Hero).
export function useOverHero(onServer: boolean) {
  // useSyncExternalStore: React's hook for following something outside React
  // (here, scrolling). The last argument is the server's answer.
  return useSyncExternalStore(subscribe, isOverHero, () => onServer);
}
