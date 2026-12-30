// coachOrder: how every coach list on the site is sorted, in GROQ.
// - The head coach first: the Studio's Head coach switch (coach.ts). true
//   sorts before false with desc. A coach saved before the switch existed
//   has no value, so coalesce counts it as off.
// - Then the Order field (1 first).
// Used by getCoaches (Home page) and getCoachesPage (Coaches page), so both
// always show the coaches in the same order.
// Tests: coaches.test.ts, coachesPage.test.ts
export const coachOrder = "order(coalesce(headCoach, false) desc, order asc)";
