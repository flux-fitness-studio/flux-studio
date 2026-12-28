// Keeping keyboard and screen reader users inside a pop-up that covers the
// page: the chat window on phones (ChatWindow.tsx) and the coach pop-up on
// the Coaches page (CoachDialog.tsx, FLU-127). Moved here from ChatWindow in
// FLU-127 so both share one copy.
// - makeRestOfPageInert: everything else on the page is out of reach
// - keepTabInside: Tab and Shift+Tab wrap around inside the pop-up
// Tests: inert.test.ts

// Makes everything on the page except `element` inert: no focus, no clicks,
// and hidden from screen readers. Walks up from the element to <body>,
// marking the elements beside it at each level. Returns a function that undoes
// it (only for the elements it marked, so anything that was already inert
// stays inert).
export function makeRestOfPageInert(element: HTMLElement): () => void {
  const marked: Element[] = [];
  let current: HTMLElement = element;
  while (current.parentElement && current !== document.body) {
    for (const sibling of Array.from(current.parentElement.children)) {
      if (sibling !== current && !sibling.hasAttribute("inert")) {
        sibling.setAttribute("inert", "");
        marked.push(sibling);
      }
    }
    current = current.parentElement;
  }
  return () => marked.forEach((sibling) => sibling.removeAttribute("inert"));
}

// The controls Tab can reach inside the pop-up.
const CONTROLS = "button:not([disabled]), input:not([disabled]), a[href]";

// For the pop-up's keydown: Tab from the last control goes back to the
// first, and Shift+Tab from the first goes to the last, so focus stays
// inside. Focus on the pop-up itself (where it can start) counts as before
// the first control: Shift+Tab from there goes to the last one too.
// Works with React's keyboard events and the browser's own.
export function keepTabInside(
  event: Pick<KeyboardEvent, "key" | "shiftKey" | "preventDefault">,
  container: HTMLElement,
): void {
  if (event.key !== "Tab") return;
  const controls = Array.from(
    container.querySelectorAll<HTMLElement>(CONTROLS),
  );
  const first = controls[0];
  const last = controls[controls.length - 1];
  if (!first || !last) return;
  const active = document.activeElement;
  if (event.shiftKey && (active === first || active === container)) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && active === last) {
    event.preventDefault();
    first.focus();
  }
}
