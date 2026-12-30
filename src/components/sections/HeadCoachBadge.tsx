// HeadCoachBadge: the small "Head coach" label, for the coach whose Head
// coach switch is on in the Studio (coach.ts). The same label in all three
// places a coach shows: the Home page's coach cards (Coaches.tsx), the
// Coaches page's cards (CoachDirectory.tsx) and the pop-up (CoachDialog.tsx),
// so it looks the same everywhere and changes in one place.
// - Plain black text in the site's small all-caps label style (like
//   "Teaches"), with no pill: on this site a rounded pill means a button,
//   and this isn't one. Under the name on the cards; above the name in the
//   pop-up, so it doesn't stack on "Teaches" (12-30; an italic line was
//   tried and looked muddled).
// - The words come from the dictionary (coaches.headCoach), so they're in the
//   page's language.
// Tests: HeadCoachBadge.test.tsx

type HeadCoachBadgeProps = {
  label: string; // "Head coach" (the studio says it in Spanish too)
};

export function HeadCoachBadge({ label }: HeadCoachBadgeProps) {
  return (
    <span className="block text-label font-bold tracking-label text-brand-black uppercase md:text-label-lg">
      {label}
    </span>
  );
}
