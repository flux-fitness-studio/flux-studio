// FitcoArrow: the ↗ after "Book on Fitco" and "Buy on Fitco" (the Schedule
// and Pricing pages, FLU-142/143), so it's clear the button leaves Flux for
// Fitco. Drawn, not the ↗ character: phones (iPhones especially) show that
// as a big grey emoji (FLU-79). Decoration only, so screen readers skip it:
// the button's words already say "on Fitco".
// Tests: FitcoArrow.test.tsx
export function FitcoArrow() {
  return (
    <svg
      aria-hidden="true"
      className="ml-2 size-4 shrink-0"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M7 17 17 7M8 7h9v9" />
    </svg>
  );
}
