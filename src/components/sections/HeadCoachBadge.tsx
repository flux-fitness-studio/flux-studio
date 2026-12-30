// HeadCoachBadge: the small "Head coach" label, for the coach whose Head
// coach switch is on in the Studio (coach.ts), under their name on the
// cards: the Home page's (Coaches.tsx) and the Coaches page's
// (CoachDirectory.tsx). One component, so both look the same and change in
// one place. Not in the pop-up (CoachDialog.tsx): every place tried there
// looked muddled next to "Teaches" (12-30).
// - Plain black text in the site's small all-caps label style (like
//   "Teaches"), with no pill: on this site a rounded pill means a button,
//   and this isn't one (an italic line was tried too and looked muddled).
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
