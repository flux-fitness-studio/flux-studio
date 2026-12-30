// HeadCoachBadge: the small "Head coach" label, for the coach whose Head
// coach switch is on in the Studio (coach.ts). The same label in all three
// places a coach shows: the Home page's coach cards (Coaches.tsx), the
// Coaches page's cards (CoachDirectory.tsx) and the pop-up (CoachDialog.tsx),
// so it looks the same everywhere and changes in one place.
// - An italic line in sentence case, in the soft black of the fun fact and
//   the cards' class names: it reads as their role, like a job title. Not a
//   pill (on this site a rounded pill means a button) and not the all-caps
//   label style, which looked like a second "Teaches" heading in the pop-up
//   (both changed 12-30).
// - The words come from the dictionary (coaches.headCoach), so they're in the
//   page's language.
// Tests: HeadCoachBadge.test.tsx

type HeadCoachBadgeProps = {
  label: string; // "Head coach" (the studio says it in Spanish too)
};

export function HeadCoachBadge({ label }: HeadCoachBadgeProps) {
  return (
    <span className="block text-[17px] text-brand-black/72 italic md:text-[19px]">
      {label}
    </span>
  );
}
