// HeadCoachBadge: the small black "Head coach" pill, for the coach whose
// Head coach switch is on in the Studio (coach.ts). The same pill in all
// three places a coach shows: the Home page's coach cards (Coaches.tsx), the
// Coaches page's cards (CoachDirectory.tsx) and the pop-up (CoachDialog.tsx),
// so it looks the same everywhere and changes in one place.
// - The words come from the dictionary (coaches.headCoach), so they're in the
//   page's language.
// Tests: HeadCoachBadge.test.tsx

type HeadCoachBadgeProps = {
  label: string; // "Head coach" (the studio says it in Spanish too)
};

export function HeadCoachBadge({ label }: HeadCoachBadgeProps) {
  return (
    <span className="inline-block w-fit rounded-full bg-brand-black px-3 py-1 text-label font-bold tracking-label text-brand-white uppercase md:text-label-lg">
      {label}
    </span>
  );
}
