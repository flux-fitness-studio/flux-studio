// useLauncherPeek: the chat launcher's looping "peek" on touch screens
// (FLU-125, docs/DECISIONS.md 2026-12-26).
// On desktop, hovering the launcher shows Fluxbot's robot, "Ask me anything"
// (on the pill) and the sand sweep (FLU-108). Phones can't hover (Tailwind's
// hover: only works with (hover: hover)), so there the launcher plays that
// look by itself, on a loop: 3s normal when it first shows, then a 3s peek,
// then 7s normal, 3s peek, 7s normal… for the whole visit, on the pill and
// the circle alike (Button's 300ms sweep slides in and out each time).
// - Touch screens only: (hover: none), the exact screens where hover: is off.
//   A tablet with a trackpad can hover, so it gets the real hover instead.
// - Never with reduced motion, or without matchMedia (very old browsers).
//   Checked again each time a wait ends, in case the visitor turned
//   reduced motion on (or connected a mouse): the loop stops there.
// - Paused while the chat is open (active false): the peek stops at once and
//   the timers are cleared. When the chat closes, the loop starts again
//   with the full 7s normal (not 3s), so it doesn't peek straight away at
//   someone who has just closed the chat.
// - Its timers are cleared if the launcher goes away.
// active: is the launcher showing with the chat closed? Returns true while
// the peek is showing.
// Used by: ChatLauncher.tsx. Tests: useLauncherPeek.test.ts,
// ChatLauncher.test.tsx
import { useEffect, useState } from "react";

// The loop, in ms (DECISIONS.md 2026-12-26): normal for INITIAL_DELAY the
// first time (PEEK_REST after the chat closes), then the peek for
// PEEK_DURATION, then normal for PEEK_REST, again and again.
export const INITIAL_DELAY = 3000;
export const PEEK_REST = 7000;
export const PEEK_DURATION = 3000;

const TOUCH_ONLY = "(hover: none)";
const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

// A touch screen without reduced motion. No matchMedia (very old browsers):
// no peek.
function canPeek(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function")
    return false;
  return (
    window.matchMedia(TOUCH_ONLY).matches &&
    !window.matchMedia(REDUCED_MOTION).matches
  );
}

export function useLauncherPeek(active: boolean): boolean {
  const [peeking, setPeeking] = useState(false);
  // Has the launcher stopped being active yet (the chat opened)? From then
  // on, every new loop starts with the full PEEK_REST.
  const [pausedOnce, setPausedOnce] = useState(false);
  // Each time active changes (the chat opens or closes), the loop starts
  // over from "normal". Updated while rendering, not in an effect (React
  // docs: "Storing information from previous renders"), so a peek that was
  // cut short can't reappear for a frame when the chat closes. (State, not
  // a ref set in the effect: Strict Mode runs effects twice in development,
  // which would make the very first wait 7s.)
  const [wasActive, setWasActive] = useState(active);
  if (active !== wasActive) {
    setWasActive(active);
    setPeeking(false);
    if (!active) setPausedOnce(true);
  }

  // The loop: wait (INITIAL_DELAY the first time, PEEK_REST after the chat
  // closes), peek for PEEK_DURATION, then wait PEEK_REST, peek… One timer at
  // a time; cleared when active changes or on unmount.
  useEffect(() => {
    if (!active || !canPeek()) return;
    let timer: ReturnType<typeof setTimeout>;
    function rest(wait: number) {
      timer = setTimeout(() => {
        // Reduced motion turned on (or a mouse connected) while it waited:
        // stop the loop. It's checked again when the chat next closes.
        if (!canPeek()) return;
        setPeeking(true);
        timer = setTimeout(() => {
          setPeeking(false);
          rest(PEEK_REST);
        }, PEEK_DURATION);
      }, wait);
    }
    rest(pausedOnce ? PEEK_REST : INITIAL_DELAY);
    return () => clearTimeout(timer);
  }, [active, pausedOnce]);

  return active && peeking;
}
