// useLauncherPeek: the chat launcher's one-time "peek" on touch screens
// (FLU-125, docs/DECISIONS.md 2026-12-26).
// On desktop, hovering the pill shows Fluxbot's robot, "Ask me anything" and
// the sand sweep (FLU-108). Phones can't hover (Tailwind's hover: only works
// with (hover: hover)), so there the pill plays that look once by itself:
// 3s after it appears, for 2.5s, then back to the bubble and its label
// (Button's 300ms sweep slides back out).
// - Touch screens only: (hover: none), the exact screens where hover: is off.
//   A tablet with a trackpad can hover, so it gets the real hover instead.
// - Never with reduced motion. Checked again when the 3s are up, in case
//   the visitor turned it on (or connected a mouse) while it waited.
// - Only while it's a pill. If it stops being one (the visitor scrolled past
//   the Hero and video, or opened the chat), before or during the peek, it's
//   skipped for good: no peek when the pill comes back.
// - Once per page load: kept in the launcher's state, not sessionStorage, so
//   a refresh plays it again. The launcher stays mounted between pages, so
//   moving around the site doesn't replay it.
// - Its timers are cleared if the launcher goes away.
// pill: is the launcher a pill right now (shown, over the Hero or video,
// chat closed)? Returns true while the peek is showing.
// Used by: ChatLauncher.tsx. Tests: useLauncherPeek.test.ts,
// ChatLauncher.test.tsx
import { useEffect, useState } from "react";

// How long the pill shows before the peek starts, and how long it lasts, in
// ms (DECISIONS.md 2026-12-26).
export const PEEK_DELAY = 3000;
export const PEEK_DURATION = 2500;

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

// waiting: not played yet. peeking: showing now. done: played or skipped,
// for the rest of this page load.
type Phase = "waiting" | "peeking" | "done";

export function useLauncherPeek(pill: boolean): boolean {
  const [phase, setPhase] = useState<Phase>("waiting");
  // Has the pill shown yet? It only counts as "gone" after it has been there:
  // a page without the pill (Policies) shouldn't use up the peek for when
  // the visitor moves to the home page.
  const [pillShown, setPillShown] = useState(false);

  // The pill went away after it had shown (scrolled past, or the chat
  // opened): the peek is cancelled for good, even if the pill comes back.
  // Recorded while rendering, not in an effect (React docs: "Storing
  // information from previous renders"). The return line below already hides
  // the peek in the same render the pill goes.
  if (pill && !pillShown) setPillShown(true);
  if (!pill && pillShown && phase !== "done") setPhase("done");

  // Wait, then start the peek, if the device still allows it (otherwise it's
  // skipped for good). Cleared if the pill goes, or on unmount.
  useEffect(() => {
    if (!pill || phase !== "waiting" || !canPeek()) return;
    const timer = setTimeout(
      () => setPhase(canPeek() ? "peeking" : "done"),
      PEEK_DELAY,
    );
    return () => clearTimeout(timer);
  }, [pill, phase]);

  // Then end it. Cleared if it's cut short, or on unmount.
  useEffect(() => {
    if (phase !== "peeking") return;
    const timer = setTimeout(() => setPhase("done"), PEEK_DURATION);
    return () => clearTimeout(timer);
  }, [phase]);

  return pill && phase === "peeking";
}
