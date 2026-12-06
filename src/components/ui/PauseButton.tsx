// PauseButton: the tiny pause/play icon in the top-right corner of anything
// that moves (the Video and each Marquee row), so visitors who get dizzy can
// stop it (FLU-71, WCAG 2.2.2).
// - Very low key: a 12px icon in the color of the text around it, faded until
//   it's hovered or reached with the keyboard
// - The tap area is still 44px, so it's easy to hit on a phone
// - The label says what the next tap does ("Pause video" ↔ "Play video"), with
//   no aria-pressed (a changing label plus aria-pressed confuses screen readers)
// The parent places it (absolute, top right) and keeps the paused state.

type PauseButtonProps = {
  paused: boolean;
  onToggle: () => void;
  labels: { pause: string; play: string };
  className?: string;
};

export function PauseButton({
  paused,
  onToggle,
  labels,
  className = "",
}: PauseButtonProps) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={paused ? labels.play : labels.pause}
      className={`flex size-11 items-center justify-center opacity-60 transition-opacity hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-current motion-reduce:transition-none ${className}`}
    >
      <svg
        viewBox="0 0 12 12"
        width="12"
        height="12"
        fill="currentColor"
        aria-hidden="true"
      >
        {paused ? (
          <path d="M3 1.5v9l7.5-4.5z" />
        ) : (
          <>
            <rect x="2" y="1.5" width="2.5" height="9" />
            <rect x="7.5" y="1.5" width="2.5" height="9" />
          </>
        )}
      </svg>
    </button>
  );
}
